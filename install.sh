#!/bin/bash
set -euo pipefail
cd -- "$(dirname -- "$0")"

uuid=clipstack@local
schema=org.gnome.shell
target="${XDG_DATA_HOME:-$HOME/.local/share}/gnome-shell/extensions/$uuid"

# Accept only unambiguous GVariant lists of extension IDs. Never eval settings.
plan_update() {
    local key=$1 current list item
    local pattern="^\\['[a-zA-Z0-9._@+-]+'(, '[a-zA-Z0-9._@+-]+')*\\]$"
    local -a entries=() keep=()
    current=$(gsettings get "$schema" "$key")
    case "$current" in
        '@as []'|'[]') ;;
        *)
            if [[ ! $current =~ $pattern ]]; then
                echo "Ukendt format i $key. Ingen ændringer foretaget." >&2
                exit 1
            fi
            list=${current:1:-1}
            IFS=, read -ra entries <<< "$list"
            ;;
    esac
    for item in "${entries[@]}"; do
        item=${item# }
        if [[ $item == "'$uuid'" ]]; then
            [[ $key == enabled-extensions ]] && return 0
            continue
        fi
        keep+=("$item")
    done
    if [[ $key == enabled-extensions ]]; then
        keep+=("'$uuid'")
    elif (( ${#keep[@]} == ${#entries[@]} )); then
        return 0
    fi
    if [[ $(gsettings writable "$schema" "$key") != true ]]; then
        echo "Kan ikke ændre $key." >&2
        exit 1
    fi
    local IFS=,
    updates[$key]="[${keep[*]}]"
    originals[$key]=$current
}

declare -A updates originals
keys=(disabled-extensions enabled-extensions)
for key in "${keys[@]}"; do
    plan_update "$key"
done
disabled=$(gsettings get "$schema" disable-user-extensions)

mkdir -p "$target"
install -m 644 metadata.json extension.js stylesheet.css "$target/"
for key in "${keys[@]}"; do
    [[ -v updates[$key] ]] || continue
    if [[ $(gsettings get "$schema" "$key") != "${originals[$key]}" ]]; then
        echo "Indstillingerne blev ændret under installationen. Prøv igen." >&2
        exit 1
    fi
    gsettings set "$schema" "$key" "${updates[$key]}"
done
if [[ $disabled == true ]]; then
    echo 'Brugerudvidelser er slået fra. Aktivér dem i Udvidelser.'
fi
echo 'Log ud og ind igen for at indlæse ClipStack.'
