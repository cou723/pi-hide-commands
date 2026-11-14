{ pkgs }:
pkgs.runCommand "pi-hide-commands" {} ''
  mkdir -p "$out/extensions/hide-commands"
  cp ${./extensions/hide-commands/index.ts} "$out/extensions/hide-commands/index.ts"
  cp ${./package.json} "$out/package.json"
  cp ${./README.md} "$out/README.md"
  cp ${./LICENSE} "$out/LICENSE"
''
