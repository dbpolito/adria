package main

import (
	"bufio"
	"context"
	_ "embed"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"os/exec"
	"strings"
	"sync"
	"time"
)

//go:embed page.js
var pageJS string

func encode(v any) json.RawMessage {
	data, err := json.Marshal(v)
	if err != nil {
		panic(err)
	}
	return data
}

// Linked migration functions live outside page scope, just as in --worker.
func link(program string) (string, error) {
	code := strings.TrimSuffix(strings.TrimPrefix(strings.TrimSpace(program), "export default "), ";")
	var files []string
	if head, body, ok := strings.Cut(code, "\n// @adria-main\n"); ok {
		blocks := strings.Split(head, "\n// @adria-page ")
		code = blocks[0]
		for _, block := range blocks[1:] {
			name, source, ok := strings.Cut(block, "\n")
			if !ok {
				return "", errors.New("invalid page boundary")
			}
			if path, auto := strings.CutSuffix(name, " auto"); auto {
				files = append(files, "["+string(encode(path))+","+source+"\n]")
			} else {
				code += "\n" + source
			}
		}
		code += "\n" + body
	}
	return strings.NewReplacer("ADRIA_PAGE", code, "ADRIA_FILES", "["+strings.Join(files, ",")+"]").Replace(pageJS), nil
}

type invocation struct {
	ID   int               `json:"call_id"`
	Args []json.RawMessage `json:"args"`
}
type answer struct {
	ID     int    `json:"id"`
	Failed bool   `json:"failed"`
	Value  string `json:"value"`
}
type call struct {
	key string
	run func() (json.RawMessage, error)
}
type dispatch struct {
	tools []tool
	write bool
	calls map[int]call
}

// A SQLite replay visits the same slots in order. Keep both successful and
// failed outcomes: a lost reply does not mean a write was never applied.
func (d *dispatch) prepare(slot int, c invocation) (func() (json.RawMessage, error), error) {
	var path string
	var args map[string]any
	if len(c.Args) != 2 || json.Unmarshal(c.Args[0], &path) != nil || json.Unmarshal(c.Args[1], &args) != nil || args == nil {
		return nil, errors.New("expected tool path and arguments")
	}
	key := string(encode(c.Args))
	if prior, ok := d.calls[slot]; ok {
		if prior.key != key {
			return nil, errors.New("tool call order changed during replay")
		}
		return prior.run, nil
	}
	for _, t := range d.tools {
		if strings.Join(t.Names, ".") != path {
			continue
		}
		confirmed := d.write
		run := sync.OnceValues(func() (json.RawMessage, error) {
			if t.Kind == "write" && !confirmed {
				return nil, errors.New("writes require a confirmed click or submit")
			}
			if t.schema == nil || t.schema.Validate(args) != nil {
				return nil, fmt.Errorf("Invalid arguments for %s", path)
			}
			ctx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
			defer cancel()
			result, err := t.call(ctx, args)
			if len(result) > maxResult {
				return nil, errors.New("tool result exceeds 256 KiB")
			}
			return result, err
		})
		if d.calls == nil {
			d.calls = make(map[int]call)
		}
		d.calls[slot] = call{key, run}
		return run, nil
	}
	return nil, errors.New("tool not granted")
}

func scanner(r io.Reader) *bufio.Scanner {
	s := bufio.NewScanner(r)
	s.Buffer(nil, 600<<10)
	return s
}

// Page code only runs in Adria's sandbox. A batch lists every unsettled
// promise, including calls already in flight from a previous suspension.
func (h *host) execute(source string, bindings any, d *dispatch) (string, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, h.exe, "--tool-vm")
	in, err := cmd.StdinPipe()
	if err != nil {
		return "", err
	}
	out, err := cmd.StdoutPipe()
	if err != nil {
		return "", err
	}
	if err = cmd.Start(); err != nil {
		return "", err
	}
	defer func() { in.Close(); cmd.Wait() }()
	frame := encode(map[string]string{"source": source, "bindings": string(encode(bindings))})
	if len(frame) > 4<<20 {
		return "", errors.New("tool frame too large")
	}
	send := json.NewEncoder(in)
	if err = send.Encode(frame); err != nil {
		return "", err
	}
	pending := map[int]bool{}
	done := make(chan answer, 24)
	count := 0
	lines := scanner(out)
	for lines.Scan() {
		line := lines.Text()
		if strings.HasPrefix(line, "!") {
			return "", errors.New(line[1:])
		}
		if !strings.HasPrefix(line, "@") {
			var text string
			err = json.Unmarshal([]byte(line), &text)
			return text, err
		}
		var batch []invocation
		if d == nil || json.Unmarshal([]byte(line[1:]), &batch) != nil || len(batch) == 0 || len(batch) > 24 {
			return "", errors.New("invalid tool batch")
		}
		for _, c := range batch {
			if pending[c.ID] {
				continue
			}
			if count >= 24 {
				return "", errors.New("too many tool calls")
			}
			pending[c.ID] = true
			run, prepErr := d.prepare(count, c)
			count++
			go func() {
				var value json.RawMessage
				failure := prepErr
				if failure == nil {
					value, failure = run()
				}
				if failure != nil {
					value = encode(failure.Error())
				}
				done <- answer{c.ID, failure != nil, string(value)}
			}()
		}
		select {
		case result := <-done:
			delete(pending, result.ID)
			if err = send.Encode(result); err != nil {
				return "", err
			}
		case <-ctx.Done():
			return "", ctx.Err()
		}
	}
	return "", errors.New("Adria tool VM stopped or timed out")
}
