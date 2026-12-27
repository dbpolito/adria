package main

import (
	"bytes"
	"context"
	"errors"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"time"
)

// Run only the bundled Adria executable. Secrets cross anonymous pipes,
// never process arguments, page bindings, or the manager's response JSON.
var storeExecutable = func() (string, error) {
	exe, err := os.Executable()
	if err != nil {
		return "", err
	}
	name := "adria"
	if runtime.GOOS == "windows" {
		name += ".exe"
	}
	return filepath.Join(filepath.Dir(exe), name), nil
}

func authStore(op, key, value string) (string, error) {
	home, err := os.UserHomeDir()
	if err != nil {
		return "", err
	}
	dir := filepath.Join(home, ".adria")
	file := filepath.Join(dir, "auth.sqlite")
	if op == "put" {
		if err = os.MkdirAll(dir, 0700); err != nil {
			return "", err
		}
		f, createErr := os.OpenFile(file, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0600)
		if createErr == nil {
			f.Close()
		} else if !os.IsExist(createErr) {
			return "", createErr
		}
	}
	info, err := os.Lstat(file)
	if os.IsNotExist(err) {
		return "", nil
	}
	if err != nil || !info.Mode().IsRegular() || runtime.GOOS != "windows" && info.Mode().Perm()&0077 != 0 {
		return "", errors.New("auth.sqlite must be a private file")
	}
	exe, err := storeExecutable()
	if err != nil {
		return "", err
	}
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, exe, "--auth-store", file)
	cmd.Stdin = bytes.NewReader(encode(map[string]string{"op": op, "account": key, "value": value}))
	out, err := cmd.Output()
	if err != nil {
		return "", errors.New("cannot access ~/.adria/auth.sqlite")
	}
	return string(out), nil
}
