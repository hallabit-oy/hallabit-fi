/* Sama funktio kuin HallaTalent-demon sopivuuslaskennassa. */
function laskeSopivuus(oma, vaatimus) {
  if (!oma || !vaatimus) return null;
  var n = Math.min(oma.length, vaatimus.length);
  var summa = 0;
  var lkm = 0;
  var i, v, o;
  for (i = 0; i < n; i++) {
    v = vaatimus[i];
    if (!(v > 0)) continue;
    o = oma[i];
    if (o == null || o < 0) o = 0;
    summa += Math.min(o / v, 1);
    lkm++;
  }
  if (!lkm) return null;
  return Math.round((summa / lkm) * 100);
}
