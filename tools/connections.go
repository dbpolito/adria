package main

import (
	"bytes"
	"context"
	_ "embed"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strings"
	"sync"
	"time"

	"github.com/google/jsonschema-go/jsonschema"
	"github.com/modelcontextprotocol/go-sdk/mcp"
)

const maxResult = 256 << 10

type endpoint struct {
	URL, Method, Description string
	Headers                  map[string]string
	InputSchema              json.RawMessage
}
type server struct {
	Type, URL, Cwd       string
	Command              []string
	Headers, Environment map[string]string
	Disabled             bool
	OAuth                json.RawMessage
}
type config struct {
	MCP  struct{ Servers map[string]server }
	API  map[string]map[string]endpoint
	Apps map[string]struct{ Read, Write []string }
}
type host struct {
	config
	showcase    bool
	scope       string
	signIn      bool
	openBrowser func(string) error
	dir, exe    string
	grants      map[string][]tool
	mu          sync.Mutex
	sessions    map[string]*mcp.ClientSession
	lists       map[string]map[string]*mcp.Tool
	catalogs    map[string][]tool
}
type tool struct {
	Names       []string        `json:"names"`
	Path        string          `json:"path"`
	Kind        string          `json:"kind"`
	Description string          `json:"description"`
	Input       json.RawMessage `json:"input"`
	Signature   string          `json:"signature"`
	schema      *jsonschema.Resolved
	call        func(context.Context, map[string]any) (json.RawMessage, error)
}

var namePattern = regexp.MustCompile(`^[A-Za-z_][\w-]*$`)
var variable = regexp.MustCompile(`\{env:([A-Za-z_]\w*)\}`)

// The showcase must never auto-load executable commands from a local file.
//
//go:embed learn.json
var showcaseConfig []byte

func load(file, exe string) (*host, error) {
	data := showcaseConfig
	if file != "--learn" {
		var err error
		data, err = os.ReadFile(file)
		if err != nil {
			return nil, err
		}
	}
	return parseHost(file, exe, data)
}

func parseHost(file, exe string, data []byte) (*host, error) {
	h := &host{dir: filepath.Dir(file), exe: exe, grants: map[string][]tool{}, sessions: map[string]*mcp.ClientSession{}, lists: map[string]map[string]*mcp.Tool{}, catalogs: map[string][]tool{}}
	h.scope = file
	h.showcase = file == "--learn"
	if err := json.Unmarshal(data, &h.config); err != nil {
		return nil, err
	}
	for id, p := range h.Apps {
		seen := map[string]bool{}
		for _, group := range []struct {
			kind  string
			paths []string
		}{{"read", p.Read}, {"write", p.Write}} {
			for _, key := range group.paths {
				names := strings.Split(key, ".")
				if len(names) != 2 || seen[key] {
					return nil, fmt.Errorf("invalid or duplicate grant %q", key)
				}
				seen[key] = true
				if h.MCP.Servers[names[0]].Disabled {
					continue
				}
				path := "tools"
				for _, n := range names {
					if !validName(n) {
						return nil, fmt.Errorf("invalid tool name %q", n)
					}
					if strings.Contains(n, "-") {
						path += `["` + n + `"]`
					} else {
						path += "." + n
					}
				}
				h.grants[id] = append(h.grants[id], tool{Names: names, Path: path, Kind: group.kind, Description: key})
			}
		}
	}
	return h, nil
}

func expand(values map[string]string) (map[string]string, error) {
	out := map[string]string{}
	for k, v := range values {
		var err error
		out[k] = variable.ReplaceAllStringFunc(v, func(token string) string {
			key := token[5 : len(token)-1]
			value := os.Getenv(key)
			if value == "" {
				err = fmt.Errorf("missing environment variable %s", key)
			}
			return value
		})
		if err != nil {
			return nil, err
		}
	}
	return out, nil
}

type headers map[string]string

func (h headers) RoundTrip(req *http.Request) (*http.Response, error) {
	r := req.Clone(req.Context())
	for k, v := range h {
		r.Header.Set(k, v)
	}
	return http.DefaultTransport.RoundTrip(r)
}
func clientFor(raw string, fields map[string]string) (*http.Client, error) {
	u, err := url.Parse(raw)
	if err != nil || u.Hostname() == "" || u.User != nil || !(u.Scheme == "https" || u.Scheme == "http" && (u.Hostname() == "localhost" || u.Hostname() == "127.0.0.1" || u.Hostname() == "::1")) {
		return nil, errors.New("use HTTPS or loopback HTTP")
	}
	values, err := expand(fields)
	if err != nil {
		return nil, err
	}
	return &http.Client{Transport: headers(values), CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}, nil
}
func (e endpoint) request(ctx context.Context, args map[string]any) (json.RawMessage, error) {
	client, err := clientFor(e.URL, e.Headers)
	if err != nil {
		return nil, err
	}
	u, _ := url.Parse(e.URL)
	var body io.Reader
	if e.Method == "" || e.Method == "GET" {
		q := u.Query()
		for k, v := range args {
			q.Set(k, fmt.Sprint(v))
		}
		u.RawQuery = q.Encode()
	} else {
		body = bytes.NewReader(encode(args))
	}
	req, err := http.NewRequestWithContext(ctx, e.Method, u.String(), body)
	if err != nil {
		return nil, errors.New("invalid HTTP request")
	}
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	res, err := client.Do(req)
	if err != nil {
		return nil, errors.New("HTTP request failed")
	}
	defer res.Body.Close()
	if res.StatusCode/100 != 2 {
		return nil, fmt.Errorf("HTTP %d", res.StatusCode)
	}
	data, err := io.ReadAll(io.LimitReader(res.Body, maxResult+1))
	if err != nil || len(data) > maxResult {
		return nil, errors.New("invalid or oversized HTTP response")
	}
	if len(data) == 0 {
		return json.RawMessage("null"), nil
	}
	if !json.Valid(data) {
		return nil, errors.New("expected a JSON response")
	}
	return data, nil
}

func (h *host) connect(ctx context.Context, name string) error {
	s := h.MCP.Servers[name]
	if s.Disabled {
		return fmt.Errorf("disabled server %s", name)
	}
	var transport mcp.Transport
	switch s.Type {
	case "local":
		if len(s.Command) == 0 {
			return errors.New("missing server command")
		}
		cmd := exec.Command(s.Command[0], s.Command[1:]...)
		cmd.Dir = s.Cwd
		if !filepath.IsAbs(cmd.Dir) {
			cmd.Dir = filepath.Join(h.dir, cmd.Dir)
		}
		env, err := expand(s.Environment)
		if err != nil {
			return err
		}
		cmd.Env = []string{}
		for _, k := range []string{"PATH", "HOME", "USER", "LANG", "TMPDIR", "TEMP", "SystemRoot", "USERPROFILE", "APPDATA"} {
			if v, ok := os.LookupEnv(k); ok {
				cmd.Env = append(cmd.Env, k+"="+v)
			}
		}
		for k, v := range env {
			cmd.Env = append(cmd.Env, k+"="+v)
		}
		transport = &mcp.CommandTransport{Command: cmd, TerminateDuration: time.Second}
	case "remote":
		c, err := clientFor(s.URL, s.Headers)
		if err != nil {
			return err
		}
		remote := &mcp.StreamableClientTransport{Endpoint: s.URL, HTTPClient: c, MaxRetries: -1}
		if string(s.OAuth) != "false" && len(s.Headers) == 0 && h.scope != "--learn" {
			handler, closeAuth, err := h.authorization(name, s)
			if err != nil {
				return err
			}
			defer closeAuth()
			remote.OAuthHandler = handler
		}
		transport = remote
	default:
		return fmt.Errorf("missing or invalid server %s", name)
	}
	client := mcp.NewClient(&mcp.Implementation{Name: "adria", Version: "1.0"}, nil)
	session, err := client.Connect(ctx, transport, nil)
	if err != nil {
		if errors.Is(err, errSignIn) {
			return errSignIn
		}
		if h.signIn {
			return errors.New("Sign-in failed. Check OAuth support, client ID, browser authorization and access to ~/.adria/auth.sqlite.")
		}
		return fmt.Errorf("cannot connect to MCP server %s", name)
	}
	list := map[string]*mcp.Tool{}
	for t, err := range session.Tools(ctx, nil) {
		if err != nil || len(list) >= 2048 {
			session.Close()
			return fmt.Errorf("cannot list tools for %s", name)
		}
		list[t.Name] = t
	}
	h.sessions[name] = session
	h.lists[name] = list
	return nil
}

func (h *host) catalog(id string) ([]tool, error) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if list, ok := h.catalogs[id]; ok {
		return list, nil
	}
	grants, ok := h.grants[id]
	if !ok {
		return nil, errors.New("no tool grants")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	list := make([]tool, 0, len(grants))
	for _, t := range grants {
		ns, name := t.Names[0], t.Names[1]
		if e, ok := h.API[ns][name]; ok {
			if t.Kind == "read" && e.Method != "" && e.Method != "GET" {
				return nil, fmt.Errorf("%s needs a write grant", t.Path)
			}
			t.Description = e.Description
			t.Input = e.InputSchema
			t.call = e.request
		} else {
			if h.sessions[ns] == nil {
				if err := h.connect(ctx, ns); err != nil {
					return nil, err
				}
			}
			spec := h.lists[ns][name]
			if spec == nil {
				return nil, fmt.Errorf("unknown tool %s", t.Path)
			}
			if t.Kind == "read" && spec.Annotations != nil && !spec.Annotations.ReadOnlyHint {
				return nil, fmt.Errorf("%s needs a write grant", t.Path)
			}
			t.Description = spec.Description
			t.Input = encode(spec.InputSchema)
			session := h.sessions[ns]
			t.call = func(ctx context.Context, args map[string]any) (json.RawMessage, error) {
				result, err := session.CallTool(ctx, &mcp.CallToolParams{Name: name, Arguments: args})
				if err != nil || result.IsError {
					return nil, errors.New("MCP call failed")
				}
				if result.StructuredContent != nil {
					return encode(result.StructuredContent), nil
				}
				var parts []string
				for _, c := range result.Content {
					if text, ok := c.(*mcp.TextContent); ok {
						parts = append(parts, text.Text)
					}
				}
				text := strings.Join(parts, "\n")
				if json.Valid([]byte(text)) {
					return json.RawMessage(text), nil
				}
				return encode(text), nil
			}
		}
		if len(t.Input) == 0 {
			t.Input = json.RawMessage(`{"type":"object"}`)
		}
		var schema jsonschema.Schema
		if err := json.Unmarshal(t.Input, &schema); err != nil {
			return nil, err
		}
		resolved, err := schema.Resolve(nil)
		if err != nil {
			return nil, err
		}
		t.schema = resolved
		t.Signature = "(input: " + string(t.Input) + ") => Promise<unknown>"
		list = append(list, t)
	}
	h.catalogs[id] = list
	return list, nil
}
