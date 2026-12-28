package main

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"fmt"
	"net/url"
	"os"
	"path/filepath"
	"slices"
	"sort"
	"strings"
	"time"
)

// Separate control protocol: only the native UI can invoke it. Never
// serialize headers, env, command arguments or credentials into the view.
type operation struct {
	Op, Name, Kind, Address, Client, App, Tool, Access string
	Learn                                              bool
}
type row struct {
	Name     string `json:"name"`
	Kind     string `json:"kind"`
	Target   string `json:"target"`
	Disabled bool   `json:"disabled"`
	OAuth    bool   `json:"oauth"`
	Signed   bool   `json:"signed"`
}
type report struct {
	Config  string   `json:"config"`
	Message string   `json:"message"`
	Rows    []row    `json:"rows"`
	Tools   []string `json:"tools"`
	Active  []string `json:"active"`
	Grants  []string `json:"grants"`
	OK      bool     `json:"ok"`
}

func profile(scope string) (string, error) {
	if !strings.HasPrefix(scope, "@") {
		return filepath.Abs(scope)
	}
	home, err := os.UserHomeDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(home, ".adria", "mcp", fmt.Sprintf("%x.json", sha256.Sum256([]byte(scope)))), nil
}
func atomicConfig(file string, data []byte) error {
	dir := filepath.Dir(file)
	if err := os.MkdirAll(dir, 0700); err != nil {
		return err
	}
	tmp, err := os.CreateTemp(dir, ".mcp-*")
	if err != nil {
		return err
	}
	defer os.Remove(tmp.Name())
	_, err = tmp.Write(data)
	if closeErr := tmp.Close(); err == nil {
		err = closeErr
	}
	if err != nil {
		return err
	}
	return os.Rename(tmp.Name(), file)
}
func validName(n string) bool {
	return namePattern.MatchString(n) && n != "constructor" && n != "prototype" && n != "__proto__" && n != "then"
}
func object(parent map[string]any, key string) map[string]any {
	value, _ := parent[key].(map[string]any)
	if value == nil {
		value = map[string]any{}
		parent[key] = value
	}
	return value
}
func (r *report) describe(h *host, req operation) {
	for id, list := range h.grants {
		if len(list) > 0 {
			r.Active = append(r.Active, id)
		}
	}
	sort.Strings(r.Active)
	names := []string{}
	for name := range h.MCP.Servers {
		names = append(names, name)
	}
	sort.Strings(names)
	for _, name := range names {
		s := h.MCP.Servers[name]
		item := row{Name: name, Kind: s.Type, Disabled: s.Disabled}
		if s.Type == "remote" {
			if u, err := url.Parse(s.URL); err == nil {
				item.Target = u.Host
			}
			item.OAuth = len(s.Headers) == 0 && string(s.OAuth) != "false"
			if item.OAuth && req.Op != "init" && h.scope != "--learn" {
				data, _ := authStore("get", h.account(name), "")
				item.Signed = data != ""
			}
		} else if len(s.Command) > 0 {
			item.Target = filepath.Base(s.Command[0])
		}
		r.Rows = append(r.Rows, item)
	}
	for id, p := range h.Apps {
		for _, path := range p.Read {
			r.Grants = append(r.Grants, id+":read:"+path)
		}
		for _, path := range p.Write {
			r.Grants = append(r.Grants, id+":write:"+path)
		}
	}
}

func manage(scope string, req operation) (report, error) {
	r := report{Rows: []row{}, Tools: []string{}, Active: []string{}, Grants: []string{}}
	file, err := profile(scope)
	if err != nil {
		return r, err
	}
	data, err := os.ReadFile(file)
	if errors.Is(err, os.ErrNotExist) && strings.HasPrefix(scope, "@") {
		data = []byte("{}")
		if scope == "@showcase" || req.Learn {
			data = showcaseConfig
			r.Config = "--learn"
		}
	} else if err != nil {
		return r, errors.New("Cannot open the tools configuration")
	} else {
		r.Config = file
	}
	h, err := parseHost(file, "", data)
	if err != nil {
		return r, errors.New("Invalid tools configuration")
	}
	if r.Config == "--learn" {
		h.scope = "--learn"
	}
	if req.Op == "init" || req.Op == "list" {
		r.describe(h, req)
		r.OK = true
		return r, nil
	}
	name := req.Name
	if !validName(name) {
		return r, errors.New("Use a server name starting with a letter or underscore, followed by letters, digits, underscores or hyphens.")
	}
	s, exists := h.MCP.Servers[name]
	if !exists && req.Op != "add" {
		return r, errors.New("Server no longer exists")
	}
	if req.Op == "connect" || req.Op == "login" {
		h.signIn = req.Op == "login"
		timeout := 15 * time.Second
		if h.signIn {
			timeout = 3 * time.Minute
		}
		ctx, cancel := context.WithTimeout(context.Background(), timeout)
		defer cancel()
		if err := h.connect(ctx, name); err != nil {
			return r, err
		}
		defer h.sessions[name].Close()
		for tool := range h.lists[name] {
			if validName(tool) {
				r.Tools = append(r.Tools, tool)
			}
		}
		sort.Strings(r.Tools)
		r.Message = fmt.Sprintf("Connected · %d tools", len(r.Tools))
	} else if req.Op == "logout" {
		if _, err := authStore("delete", h.account(name), ""); err != nil {
			return r, err
		}
		r.Message = "Signed out on this device"
	} else {
		// Preserve unrelated REST entries, server options and future fields.
		var doc map[string]any
		dec := json.NewDecoder(bytes.NewReader(data))
		dec.UseNumber()
		if dec.Decode(&doc) != nil || doc == nil {
			return r, errors.New("Invalid tools file")
		}
		servers := object(object(doc, "mcp"), "servers")
		apps := object(doc, "apps")
		switch req.Op {
		case "add":
			if exists || h.API[name] != nil {
				return r, errors.New("That server name is already in use")
			}
			address := strings.TrimSpace(req.Address)
			if req.Kind == "remote" {
				if _, err := clientFor(address, nil); err != nil {
					return r, err
				}
				u, _ := url.Parse(address)
				if u.Fragment != "" || u.RawQuery != "" {
					return r, errors.New("Use a server URL without query parameters or credentials")
				}
				remote := map[string]any{"type": "remote", "url": address}
				if req.Client != "" {
					remote["oauth"] = map[string]string{"client_id": req.Client}
				}
				servers[name] = remote
			} else if req.Kind == "local" {
				argv := strings.Fields(address)
				if strings.HasPrefix(address, "[") && json.Unmarshal([]byte(address), &argv) != nil {
					return r, errors.New("Invalid JSON command array")
				}
				if len(argv) == 0 || argv[0] == "" {
					return r, errors.New("Enter a command")
				}
				servers[name] = map[string]any{"type": "local", "command": argv}
			} else {
				return r, errors.New("Choose local or remote")
			}
			r.Message = "Server added. Connect to review tools."
		case "enable", "disable":
			object(servers, name)["disabled"] = req.Op == "disable"
			r.Message = "Server settings saved"
		case "remove", "grant":
			if req.Op == "remove" {
				delete(servers, name)
				if s.Type == "remote" && h.scope != "--learn" {
					if _, err = authStore("delete", h.account(name), ""); err != nil {
						return r, err
					}
				}
				r.Message = "Server removed"
			} else {
				if !validName(req.Tool) || req.App == "" || !slices.Contains([]string{"read", "write", "off"}, req.Access) {
					return r, errors.New("Choose an app, tool and permission")
				}
				object(apps, req.App)
				r.Message = "App permission saved"
			}
			for id := range apps {
				if req.Op == "grant" && id != req.App {
					continue
				}
				app := object(apps, id)
				for _, kind := range []string{"read", "write"} {
					paths, _ := app[kind].([]any)
					paths = slices.DeleteFunc(paths, func(v any) bool {
						path, _ := v.(string)
						if req.Op == "remove" {
							return strings.HasPrefix(path, name+".")
						}
						return path == name+"."+req.Tool
					})
					if req.Op == "grant" && req.Access == kind {
						paths = append(paths, name+"."+req.Tool)
					}
					if len(paths) > 0 {
						app[kind] = paths
					} else {
						delete(app, kind)
					}
				}
			}
		default:
			return r, errors.New("Unknown server operation")
		}
		updated, err := json.MarshalIndent(doc, "", "  ")
		if err != nil {
			return r, err
		}
		h, err = parseHost(file, "", updated)
		if err != nil {
			return r, err
		}
		if err := atomicConfig(file, append(updated, '\n')); err != nil {
			return r, errors.New("Cannot save the tools configuration")
		}
		r.Config = file
	}
	r.describe(h, req)
	r.OK = true
	return r, nil
}
