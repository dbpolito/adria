package main

import (
	"context"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"fmt"
	"net"
	"net/http"
	"net/url"
	"os/exec"
	"runtime"
	"sync"
	"time"

	"github.com/modelcontextprotocol/go-sdk/auth"
	"github.com/modelcontextprotocol/go-sdk/oauthex"
	"golang.org/x/oauth2"
)

var errSignIn = errors.New("Sign in required")

type credentials struct {
	Config oauth2.Config
	Token  oauth2.Token
}

func (h *host) account(name string) string {
	s := h.MCP.Servers[name]
	return fmt.Sprintf("%x", sha256.Sum256(encode([]string{h.scope, name, s.URL, string(s.OAuth)})))
}

// Persist rotations as well as the initial exchange. Neither the page nor
// the desktop control protocol receives a token or an OAuth client secret.
type savedSource struct {
	mu      sync.Mutex
	key     string
	session credentials
	source  oauth2.TokenSource
}

func (s *savedSource) save() error {
	_, err := authStore("put", s.key, string(encode(s.session)))
	return err
}
func (s *savedSource) Token() (*oauth2.Token, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	token, err := s.source.Token()
	if err != nil {
		return nil, errSignIn
	}
	if token.AccessToken != s.session.Token.AccessToken || token.RefreshToken != s.session.Token.RefreshToken || !token.Expiry.Equal(s.session.Token.Expiry) {
		s.session.Token = *token
		if err := s.save(); err != nil {
			return nil, err
		}
	}
	return token, nil
}

// Page execution may refresh an existing session but must never trigger
// interactive sign-in. Only the native manager can start a browser flow.
type silentAuth struct{ source oauth2.TokenSource }

func (s silentAuth) TokenSource(context.Context) (oauth2.TokenSource, error) { return s.source, nil }
func (s silentAuth) Authorize(_ context.Context, _ *http.Request, res *http.Response) error {
	res.Body.Close()
	return errSignIn
}
func openURL(raw string) error {
	var cmd *exec.Cmd
	switch runtime.GOOS {
	case "darwin":
		cmd = exec.Command("open", raw)
	case "windows":
		cmd = exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", raw)
	default:
		cmd = exec.Command("xdg-open", raw)
	}
	if err := cmd.Start(); err != nil {
		return err
	}
	go cmd.Wait()
	return nil
}

func callback(listener net.Listener, open func(string) error) auth.AuthorizationCodeFetcher {
	return func(ctx context.Context, args *auth.AuthorizationArgs) (*auth.AuthorizationResult, error) {
		u, err := url.Parse(args.URL)
		if err != nil || u.Scheme != "https" || u.Host == "" || u.User != nil || u.Query().Get("state") == "" {
			return nil, errors.New("invalid authorization URL")
		}
		result := make(chan *auth.AuthorizationResult, 1)
		srv := &http.Server{ReadHeaderTimeout: 5 * time.Second, Handler: http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			w.Header().Set("Cache-Control", "no-store")
			w.Header().Set("Content-Type", "text/plain; charset=utf-8")
			q := r.URL.Query()
			if r.Host != listener.Addr().String() || r.Method != "GET" || r.URL.Path != "/callback" || q.Get("state") != u.Query().Get("state") {
				http.Error(w, "Invalid authorization response", 400)
				return
			}
			var reply *auth.AuthorizationResult
			if q.Get("code") != "" && q.Get("error") == "" {
				reply = &auth.AuthorizationResult{Code: q.Get("code"), State: q.Get("state"), Iss: q.Get("iss")}
			}
			fmt.Fprintln(w, "Return to Adria to check your sign-in. You can close this tab.")
			select {
			case result <- reply:
			default:
			}
		})}
		go srv.Serve(listener)
		defer srv.Shutdown(context.Background())
		if err := open(args.URL); err != nil {
			return nil, err
		}
		select {
		case <-ctx.Done():
			return nil, ctx.Err()
		case res := <-result:
			if res == nil {
				return nil, errors.New("authorization declined")
			}
			return res, nil
		}
	}
}

func (h *host) authorization(name string, s server) (auth.OAuthHandler, func(), error) {
	key := h.account(name)
	client := &http.Client{Timeout: 20 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	if !h.signIn {
		var session credentials
		var source oauth2.TokenSource
		data, err := authStore("get", key, "")
		if err != nil {
			return nil, nil, err
		}
		if data != "" && json.Unmarshal([]byte(data), &session) == nil {
			ctx := context.WithValue(context.Background(), oauth2.HTTPClient, client)
			source = &savedSource{key: key, session: session, source: session.Config.TokenSource(ctx, &session.Token)}
		}
		return silentAuth{source}, func() {}, nil
	}
	var settings struct {
		ClientID string `json:"client_id"`
		Port     uint16 `json:"callback_port"`
	}
	if len(s.OAuth) > 0 && string(s.OAuth) != "true" {
		if err := json.Unmarshal(s.OAuth, &settings); err != nil {
			return nil, nil, errors.New("invalid OAuth configuration")
		}
	}
	listener, err := net.Listen("tcp4", fmt.Sprintf("127.0.0.1:%d", settings.Port))
	if err != nil {
		return nil, nil, errors.New("Cannot open the local sign-in callback port")
	}
	redirect := "http://" + listener.Addr().String() + "/callback"
	open := h.openBrowser
	if open == nil {
		open = openURL
	}
	cfg := &auth.AuthorizationCodeHandlerConfig{
		Client: client, RedirectURL: redirect, RequestRefreshToken: true,
		AuthorizationCodeFetcher: callback(listener, open),
		NewTokenSource: func(ctx context.Context, c *oauth2.Config, t *oauth2.Token) (oauth2.TokenSource, error) {
			source := &savedSource{key: key, session: credentials{*c, *t}, source: c.TokenSource(ctx, t)}
			return source, source.save()
		},
	}
	if settings.ClientID != "" {
		cfg.PreregisteredClient = &oauthex.ClientCredentials{ClientID: settings.ClientID}
	} else {
		cfg.DynamicClientRegistrationConfig = &auth.DynamicClientRegistrationConfig{Metadata: &oauthex.ClientRegistrationMetadata{
			ClientName: "Adria", RedirectURIs: []string{redirect}, TokenEndpointAuthMethod: "none", GrantTypes: []string{"authorization_code", "refresh_token"}, ResponseTypes: []string{"code"},
		}}
	}
	handler, err := auth.NewAuthorizationCodeHandler(cfg)
	if err != nil {
		listener.Close()
		return nil, nil, err
	}
	return handler, func() { listener.Close() }, nil
}
