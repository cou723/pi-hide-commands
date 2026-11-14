{
  description = "Hide selected Pi slash commands from autocomplete";
  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";
    pi.url = "github:earendil-works/pi/v1.5.2";
  };
  outputs = { self, nixpkgs, pi, ... }:
    let
      systems = [ "x86_64-linux" "aarch64-linux" "aarch64-darwin" "x86_64-darwin" ];
      eachSystem = nixpkgs.lib.genAttrs systems;
    in {
      packages = eachSystem (system: {
        default = import ./package.nix { pkgs = nixpkgs.legacyPackages.${system}; };
      });
      checks = eachSystem (system:
        let pkgs = nixpkgs.legacyPackages.${system};
        in {
          default = pkgs.runCommand "pi-hide-commands-tests" {
            nativeBuildInputs = [ pkgs.nodejs_24 ];
          } ''
            export HOME="$TMPDIR/home"
            mkdir -p "$HOME"
            PI_PACKAGE_DIR=${pi.packages.${system}.default}/lib/pi \
            HIDE_COMMANDS_ROOT=${self.packages.${system}.default} \
              node ${./test/smoke-test.mjs}
            touch "$out"
          '';
        });
    };
}
