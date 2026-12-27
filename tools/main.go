package main

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"os"
	"os/exec"
	"strings"
)

type request struct {
	ID, Action, ResultField         string
	Confirmed, Catalog, Wait, Defer bool
	Answers                         []json.RawMessage
	Widgets                         []struct {
		ID, Program         string
		State, InitialState json.RawMessage
	}
}
type result struct {
	Request, Patches, Data json.RawMessage
	Keys, Refresh          []string
	Searched               bool
}
type page struct {
	program, source string
	cache           map[string]json.RawMessage
	pending         map[string]chan json.RawMessage
	snapshot        string
	action          dispatch
}

func (p *page) collect(wait bool) {
	for key, ch := range p.pending {
		var value json.RawMessage
		if wait {
			value = <-ch
		} else {
			select {
			case value = <-ch:
			default:
				continue
			}
		}
		if len(p.cache) >= 16 {
			for old := range p.cache {
				delete(p.cache, old)
				break
			}
		}
		p.cache[key] = value
		delete(p.pending, key)
	}
	pairs := [][2]any{}
	for key, value := range p.cache {
		pairs = append(pairs, [2]any{key, value})
	}
	p.snapshot = string(encode(pairs))
}
func (h *host) render(p *page, r request, line string) (string, error) {
	if r.Catalog {
		list, err := h.catalog(r.ID)
		if err != nil {
			return "", err
		}
		return "#" + string(encode(list)), nil
	}
	if len(r.Answers) == 0 || p.snapshot == "" {
		p.collect(false)
		p.action = dispatch{write: r.Confirmed && (strings.HasPrefix(r.Action, "onClick:") || strings.HasPrefix(r.Action, "onSubmit:"))}
	}
	widgets := []map[string]any{}
	for _, w := range r.Widgets {
		if w.State == nil {
			w.State = json.RawMessage("{}")
		}
		item := map[string]any{"id": w.ID, "state": w.State}
		if w.InitialState != nil {
			item["initialState"] = w.InitialState
		}
		widgets = append(widgets, item)
	}
	if r.Answers == nil {
		r.Answers = []json.RawMessage{}
	}
	input := string(encode(map[string]any{"id": r.ID, "event": r.Action, "widgets": widgets, "answers": r.Answers}))
	evaluate := func(key, snapshot string, discover bool) (result, error) {
		var out result
		list := h.grants[r.ID]
		if discover {
			var err error
			list, err = h.catalog(r.ID)
			if err != nil {
				return out, err
			}
		}
		var d *dispatch
		if key != "" {
			d = &dispatch{tools: list}
		} else if r.Action != "mount" {
			d = &p.action
			d.tools = list
		}
		text, err := h.execute(p.source, map[string]any{"inputJSON": input, "cacheJSON": snapshot, "loadKey": key, "catalog": list}, d)
		if err != nil {
			return out, err
		}
		err = json.Unmarshal([]byte(text), &out)
		return out, err
	}
	// The showcase uses query loaders only. Submitting a search first paints
	// its loading view, even if the MCP handshake is slow or offline.
	discover := (r.Action != "mount" && !h.showcase) || r.Wait
	out, err := evaluate("", p.snapshot, discover)
	if err == nil && out.Searched && !r.Defer && !discover {
		out, err = evaluate("", p.snapshot, true)
	}
	if err != nil {
		return "", err
	}
	if out.Request != nil {
		return "@" + string(out.Request), nil
	}
	for _, key := range out.Refresh {
		delete(p.cache, key)
		delete(p.pending, key)
	}
	if len(out.Keys) > 8 {
		return "", errors.New("use at most eight queries per page")
	}
	loading := r.Defer && out.Searched
	for _, key := range out.Keys {
		if p.cache[key] != nil {
			continue
		}
		loading = true
		if r.Defer || r.Action != "mount" || p.pending[key] != nil || len(p.pending) >= 8 {
			continue
		}
		ch := make(chan json.RawMessage, 1)
		p.pending[key] = ch
		snapshot := p.snapshot
		go func() {
			row, err := evaluate(key, snapshot, true)
			if err == nil && (row.Data == nil || len(row.Data) > maxResult) {
				err = errors.New("return up to 256 KiB from query(); use db outside the loader")
			}
			if err != nil {
				ch <- encode(map[string]string{"error": err.Error()})
			} else {
				ch <- encode(map[string]any{"data": row.Data})
			}
		}()
	}
	if loading && r.Wait {
		p.collect(true)
		out, err = evaluate("", p.snapshot, true)
		if err != nil {
			return "", err
		}
		if out.Request != nil {
			return "@" + string(out.Request), nil
		}
		loading = false
	}
	reply, err := h.execute("", map[string]string{"inputJSON": line, "outputJSON": string(out.Patches)}, nil)
	if loading {
		reply = "~" + reply
	}
	return reply, err
}

func (h *host) serve() error {
	pages := map[string]*page{}
	lines := scanner(os.Stdin)
	for lines.Scan() {
		line := lines.Text()
		reply, err := func() (string, error) {
			var r request
			if err := json.Unmarshal([]byte(line), &r); err != nil {
				return "", err
			}
			program := ""
			for _, w := range r.Widgets {
				if w.ID == r.ID {
					program = w.Program
					break
				}
			}
			if _, ok := h.grants[r.ID]; !ok || !strings.HasPrefix(strings.TrimSpace(program), "export default function") || r.ResultField != "" {
				if r.Catalog {
					return "", errors.New("this application has no tool grants")
				}
				cmd := exec.Command(h.exe, "--worker")
				cmd.Stdin = strings.NewReader(line + "\n")
				data, err := cmd.Output()
				return string(bytes.TrimSpace(data)), err
			}
			p := pages[r.ID]
			if p == nil || p.program != program {
				source, err := link(program)
				if err != nil {
					return "", err
				}
				p = &page{program: program, source: source, cache: map[string]json.RawMessage{}, pending: map[string]chan json.RawMessage{}}
				pages[r.ID] = p
			}
			return h.render(p, r, line)
		}()
		if err != nil {
			reply = "!" + strings.NewReplacer("\n", " ", "\r", " ").Replace(err.Error())
		}
		if len(reply) > 512<<10 || strings.ContainsAny(reply, "\r\n") {
			reply = "!Invalid or oversized tool reply"
		}
		if _, err := fmt.Println(reply); err != nil {
			return err
		}
	}
	return lines.Err()
}
func run(args []string, w io.Writer) error {
	if len(args) == 3 && args[0] == "--manage" {
		var req operation
		if err := json.Unmarshal([]byte(args[2]), &req); err != nil {
			return err
		}
		report, err := manage(args[1], req)
		if err != nil {
			report.Message = err.Error()
		}
		return json.NewEncoder(w).Encode(report)
	}
	if len(args) < 1 || len(args) > 2 {
		return errors.New("usage: adria-tools CONFIG [ADRIA]")
	}
	h, err := load(args[0], args[len(args)-1])
	if err != nil {
		return err
	}
	defer func() {
		h.mu.Lock()
		defer h.mu.Unlock()
		for _, session := range h.sessions {
			session.Close()
		}
	}()
	if len(args) == 2 {
		return h.serve()
	}
	for id := range h.grants {
		list, err := h.catalog(id)
		if err != nil {
			return err
		}
		fmt.Fprintln(w, id, string(encode(list)))
	}
	return nil
}
func main() {
	if err := run(os.Args[1:], os.Stdout); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
