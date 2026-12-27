package main

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/modelcontextprotocol/go-sdk/mcp"
	"runtime"
)

func TestManage(t *testing.T) {
	file := filepath.Join(t.TempDir(), "tools.json")
	if err := os.WriteFile(file, []byte(`{"api":{"existing":{"list":{"url":"https://example.com","headers":{"Authorization":"private"}}}},"apps":{"sample":{"read":["existing.list"]}}}`), 0600); err != nil {
		t.Fatal(err)
	}
	do := func(op string) report {
		t.Helper()
		r, err := manage(file, operation{Op: op, Name: "demo", Kind: "local", Address: `["demo","private argument"]`, Tool: "list", App: "sample", Access: "read"})
		if err != nil || !r.OK {
			t.Fatalf("%s: %v", op, err)
		}
		if strings.Contains(string(encode(r)), "private") {
			t.Fatal("private settings leaked to panel")
		}
		return r
	}
	if len(do("add").Grants) != 1 {
		t.Fatal("adding a server granted access")
	}
	if len(do("grant").Grants) != 2 {
		t.Fatal("no permission")
	}
	if !do("disable").Rows[0].Disabled {
		t.Fatal("not disabled")
	}
	h, err := load(file, "")
	if err != nil || len(h.grants["sample"]) != 1 {
		t.Fatal("disabled server still available")
	}
	if do("enable").Rows[0].Disabled {
		t.Fatal("not enabled")
	}
	r := do("remove")
	if len(r.Rows) != 0 || len(r.Grants) != 1 || r.Grants[0] != "sample:read:existing.list" {
		t.Fatal(r)
	}
	data, _ := os.ReadFile(file)
	if !strings.Contains(string(data), "private") {
		t.Fatal("unrelated API configuration lost")
	}
}

func TestBrowserLogin(t *testing.T) {
	home := t.TempDir()
	t.Setenv("HOME", home)
	t.Setenv("USERPROFILE", home)
	old := storeExecutable
	t.Cleanup(func() { storeExecutable = old })
	storeExecutable = func() (string, error) {
		name := "adria"
		if runtime.GOOS == "windows" {
			name += ".exe"
		}
		return filepath.Abs(filepath.Join("..", name))
	}
	server := mcp.NewServer(&mcp.Implementation{Name: "test", Version: "1"}, nil)
	server.AddTool(&mcp.Tool{Name: "list", InputSchema: map[string]any{"type": "object"}}, func(context.Context, *mcp.CallToolRequest) (*mcp.CallToolResult, error) {
		return &mcp.CallToolResult{}, nil
	})
	endpoint := mcp.NewStreamableHTTPHandler(func(*http.Request) *mcp.Server { return server }, nil)
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		root := "http://" + r.Host
		w.Header().Set("Content-Type", "application/json")
		switch r.URL.Path {
		case "/.well-known/oauth-authorization-server":
			fmt.Fprintf(w, `{"issuer":%q,"authorization_endpoint":"https://auth.example.org/authorize","registration_endpoint":"%s/register","token_endpoint":"%s/token","code_challenge_methods_supported":["S256"]}`, root, root, root)
		case "/register":
			var client map[string]any
			json.NewDecoder(r.Body).Decode(&client)
			client["client_id"] = "desktop"
			w.WriteHeader(201)
			json.NewEncoder(w).Encode(client)
		case "/token":
			if r.FormValue("grant_type") == "refresh_token" {
				if r.FormValue("refresh_token") != "first" {
					t.Error("missing refresh token")
				}
				fmt.Fprint(w, `{"access_token":"second","refresh_token":"rotated","token_type":"Bearer","expires_in":3600}`)
			} else {
				if r.FormValue("code_verifier") == "" || r.FormValue("code") != "test-code" {
					t.Error("missing PKCE exchange")
				}
				fmt.Fprint(w, `{"access_token":"initial","refresh_token":"first","token_type":"Bearer","expires_in":3600}`)
			}
		case "/mcp":
			a := r.Header.Get("Authorization")
			if a == "Bearer initial" || a == "Bearer second" {
				endpoint.ServeHTTP(w, r)
				return
			}
			w.Header().Set("WWW-Authenticate", "Bearer")
			w.WriteHeader(http.StatusUnauthorized)
		default:
			http.NotFound(w, r)
		}
	}))
	defer srv.Close()
	file := filepath.Join(t.TempDir(), "tools.json")
	os.WriteFile(file, []byte(fmt.Sprintf(`{"mcp":{"servers":{"demo":{"type":"remote","url":"%s/mcp"}}}}`, srv.URL)), 0600)
	check := func(login bool) error {
		h, err := load(file, "")
		if err != nil {
			return err
		}
		h.signIn = login
		h.openBrowser = func(raw string) error {
			if !login {
				t.Fatal("unexpected sign-in prompt")
			}
			u, _ := url.Parse(raw)
			q := u.Query()
			if q.Get("code_challenge_method") != "S256" || q.Get("state") == "" {
				return fmt.Errorf("missing PKCE or state")
			}
			for _, state := range []string{"invalid", q.Get("state")} {
				res, err := http.Get(q.Get("redirect_uri") + "?code=test-code&state=" + url.QueryEscape(state))
				if err != nil {
					return err
				}
				res.Body.Close()
				if (res.StatusCode == 200) != (state == q.Get("state")) {
					t.Error("incorrect state validation")
				}
			}
			return nil
		}
		ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
		defer cancel()
		if err = h.connect(ctx, "demo"); err != nil {
			return err
		}
		if h.lists["demo"]["list"] == nil {
			t.Fatal("missing tool")
		}
		return h.sessions["demo"].Close()
	}
	if err := check(false); err == nil {
		t.Fatal("connected without credentials")
	}
	if err := check(true); err != nil {
		t.Fatal(err)
	}
	h, _ := load(file, "")
	account := h.account("demo")
	data, err := authStore("get", account, "")
	if err != nil {
		t.Fatal(err)
	}
	db, err := os.ReadFile(filepath.Join(home, ".adria", "auth.sqlite"))
	if err != nil || !strings.HasPrefix(string(db), "SQLite format 3") {
		t.Fatal("missing SQLite credential database")
	}
	config, _ := os.ReadFile(file)
	if strings.Contains(string(config), "initial") || strings.Contains(string(config), "first") {
		t.Fatal("tokens leaked to configuration")
	}
	var session credentials
	json.Unmarshal([]byte(data), &session)
	session.Token.Expiry = time.Now().Add(-time.Minute)
	if _, err := authStore("put", account, string(encode(session))); err != nil {
		t.Fatal(err)
	}
	if err := check(false); err != nil {
		t.Fatal(err)
	}
	data, _ = authStore("get", account, "")
	if !strings.Contains(data, "rotated") {
		t.Fatal("refresh token not persisted")
	}
	if _, err := manage(file, operation{Op: "logout", Name: "demo"}); err != nil {
		t.Fatal(err)
	}
	if err := check(false); err == nil {
		t.Fatal("connected after sign-out")
	}
}
