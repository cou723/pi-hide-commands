# pi-hide-commands

Hide selected slash commands from Pi's interactive autocomplete without changing command execution.

## Install

Requires Pi 1.5.2 or newer. Try or install with:

```sh
pi -e git:github.com/cou723/pi-hide-commands
pi install git:github.com/cou723/pi-hide-commands
```

For reproducible installation pin a Git commit. Alternatively, `nix build github:cou723/pi-hide-commands` and load the result with `pi -e ./result`. Do not load the same extension twice.

## Configure

Create `~/.pi/agent/hide-commands.json` (or `hide-commands.json` in `PI_CODING_AGENT_DIR`):

```json
{"commands": ["scoped-models", "share"]}
```

Names are exact and case-sensitive; a leading `/` is optional. Built-in, extension, skill and prompt command names are supported when returned by the existing provider. An absent configuration hides nothing. Invalid configuration displays a warning and hides nothing. Restart Pi or use `/reload` after edits.

## Scope and limitations

This only filters the interactive slash autocomplete list. **It is not a security or permission control:** manually entered commands still execute, and other APIs can still invoke them. It does not alter files, model scope, settings, registered commands, file completion, or argument completion. Other autocomplete extensions can replace or add results after this filter; load order matters. The extension does not replace the editor. It does not suppress command names shown outside interactive autocomplete.

## Development

```sh
nix build .#checks.x86_64-linux.default --no-link -L
```

Tests exercise Pi's extension loader and real combined autocomplete provider without network or model calls. Live terminal behavior should also be checked when changing UI integrations.

## License

MIT
