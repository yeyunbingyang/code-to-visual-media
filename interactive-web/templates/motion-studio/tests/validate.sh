set -eu
cd "$(dirname "$0")/.."
log=$(mktemp)
trap 'rm -f "$log"' EXIT
for x in penguin reina;do
 if [ "$x" = "penguin" ];then geo=303x247;else geo=1024x1536;fi
 for f in psd/${x}*.psd; do
  echo "$f"
  convert -size $geo xc:none \( "$f" -delete 0 \) -background none -flatten png:"$log"
  ae=$(compare -metric AE assets/$x/reference.png "$log" null: 2>&1 || true);echo "$ae";test "$ae" = 0
  echo
 done
done
