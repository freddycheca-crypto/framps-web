// Demo de Failtime en framps.app: Weibull de 2 parámetros por regresión de rangos medianos (MRR),
// datos completos (4 fallas, sin suspensiones). Rangos de Benard y regresión de ln t sobre ln(-ln(1-F)).
(function () {
  'use strict';
  var en = document.documentElement.lang === 'en';
  var T = en ? {
    error: 'Enter four failure times greater than zero.',
    pocos: 'With only 4 failures this is an indicative estimate.',
    bandas: [
      'β below 0.8: early failures (infant mortality). Look at installation, assembly or manufacturing quality; age-based replacement does not help.',
      'β close to 1: random failures. The failure rate does not depend on age, so replacing by age does not reduce failures.',
      'β between 1.5 and 4: wear-out. Risk grows with age, so a preventive replacement before η can make sense.',
      'β above 4: rapid wear-out. Failures concentrate in a narrow age range; a well-chosen replacement age is very effective.'
    ],
    eje: 'Operating hours', ejeY: 'Unreliability F(t)'
  } : {
    error: 'Escribe cuatro horas de falla mayores que cero.',
    pocos: 'Con solo 4 fallas, el resultado es una estimación orientativa.',
    bandas: [
      'β menor que 0,8: fallas tempranas (mortalidad infantil). Revisa instalación, montaje o calidad de fabricación; reemplazar por edad no ayuda.',
      'β cerca de 1: fallas aleatorias. La tasa de falla no depende de la edad, así que reemplazar por edad no reduce las fallas.',
      'β entre 1,5 y 4: desgaste. El riesgo crece con la edad, así que un reemplazo preventivo antes de η puede tener sentido.',
      'β mayor que 4: desgaste acelerado. Las fallas se concentran en un rango corto de edad; una edad de reemplazo bien elegida es muy efectiva.'
    ],
    eje: 'Horas de operación', ejeY: 'Probabilidad de falla F(t)'
  };
  var nf = new Intl.NumberFormat(en ? 'en-US' : 'es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var np = new Intl.NumberFormat(en ? 'en-US' : 'es-EC', { maximumFractionDigits: 0 });
  var nh = new Intl.NumberFormat(en ? 'en-US' : 'es-EC', { maximumFractionDigits: 0 });

  function ajustar(tiempos) {
    var t = tiempos.slice().sort(function (a, b) { return a - b; });
    var n = t.length, x = [], y = [], i;
    for (i = 0; i < n; i++) {
      var F = (i + 1 - 0.3) / (n + 0.4);
      x.push(Math.log(-Math.log(1 - F)));
      y.push(Math.log(t[i]));
    }
    var mx = 0, my = 0;
    for (i = 0; i < n; i++) { mx += x[i]; my += y[i]; }
    mx /= n; my /= n;
    var sxy = 0, sxx = 0;
    for (i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) * (x[i] - mx); }
    var b = sxy / sxx;
    if (!(b > 0)) return null;
    return { beta: 1 / b, eta: Math.exp(my - b * mx), t: t, x: x };
  }

  function banda(beta) {
    var b = Math.round(beta * 100) / 100;
    if (b < 0.8) return 0;
    if (b <= 1.5) return 1;
    if (b <= 4) return 2;
    return 3;
  }

  var NS = 'http://www.w3.org/2000/svg';
  function el(nombre, attrs, texto) {
    var e = document.createElementNS(NS, nombre);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (texto != null) e.textContent = texto;
    return e;
  }

  function dibujar(svg, r) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var W = 320, H = 220, L = 44, R = 10, A = 10, B = 34;
    var lx0 = Math.log(r.t[0] / 2.5), lx1 = Math.log(r.t[r.t.length - 1] * 2.5);
    var Fs = [0.01, 0.05, 0.1, 0.2, 0.5, 0.9, 0.99];
    var ly = function (F) { return Math.log(-Math.log(1 - F)); };
    var y0 = ly(0.01), y1 = ly(0.99);
    var px = function (lt) { return L + (lt - lx0) / (lx1 - lx0) * (W - L - R); };
    var py = function (v) { return H - B - (v - y0) / (y1 - y0) * (H - A - B); };

    Fs.forEach(function (F) {
      var yy = py(ly(F));
      svg.appendChild(el('line', { x1: L, x2: W - R, y1: yy, y2: yy, 'class': 'g-reja' }));
      svg.appendChild(el('text', { x: L - 5, y: yy + 3.5, 'text-anchor': 'end', 'class': 'g-txt' }, np.format(F * 100) + '%'));
    });
    var d = Math.pow(10, Math.floor(Math.log(Math.exp(lx0)) / Math.LN10));
    for (var dec = d; dec < Math.exp(lx1); dec *= 10) {
      [1, 2, 5].forEach(function (m) {
        var v = dec * m;
        if (v < Math.exp(lx0) || v > Math.exp(lx1)) return;
        var xx = px(Math.log(v));
        svg.appendChild(el('line', { x1: xx, x2: xx, y1: A, y2: H - B, 'class': 'g-reja' }));
        svg.appendChild(el('text', { x: xx, y: H - B + 13, 'text-anchor': 'middle', 'class': 'g-txt' }, nh.format(v)));
      });
    }
    svg.appendChild(el('rect', { x: L, y: A, width: W - L - R, height: H - A - B, 'class': 'g-marco' }));
    svg.appendChild(el('text', { x: (L + W - R) / 2, y: H - 4, 'text-anchor': 'middle', 'class': 'g-txt' }, T.eje));

    var lineaY = function (lt) { return r.beta * (lt - Math.log(r.eta)); };
    var ya = Math.max(y0, Math.min(y1, lineaY(lx0))), yb = Math.max(y0, Math.min(y1, lineaY(lx1)));
    var xa = ya / r.beta + Math.log(r.eta), xb = yb / r.beta + Math.log(r.eta);
    svg.appendChild(el('line', { x1: px(xa), y1: py(ya), x2: px(xb), y2: py(yb), 'class': 'g-recta' }));
    r.t.forEach(function (ti, i) {
      svg.appendChild(el('circle', { cx: px(Math.log(ti)), cy: py(r.x[i]), r: 4.5, 'class': 'g-punto' }));
    });
  }

  function calcular(ev) {
    if (ev) ev.preventDefault();
    var campos = document.querySelectorAll('#demo-form input');
    var valores = [], ok = true;
    campos.forEach(function (c) {
      var v = Number(c.value);
      if (!(v > 0) || !isFinite(v)) ok = false;
      valores.push(v);
    });
    var r = ok ? ajustar(valores) : null;
    var err = document.getElementById('demo-error');
    if (!r) {
      err.textContent = T.error;
      return;
    }
    err.textContent = '';
    document.getElementById('demo-beta').textContent = nf.format(r.beta);
    document.getElementById('demo-eta').textContent = nh.format(r.eta) + ' h';
    document.getElementById('demo-lectura').textContent = T.bandas[banda(r.beta)] + ' ' + T.pocos;
    dibujar(document.getElementById('demo-grafico'), r);
  }

  var form = document.getElementById('demo-form');
  if (form) {
    form.addEventListener('submit', calcular);
    calcular();
  }
})();
