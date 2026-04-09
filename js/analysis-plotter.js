'use strict';

/**
 * Plot result from the beam analysis calculation into a graph
 */
class AnalysisPlotter {
    constructor(container) {
        this.container = container;
        this._chart    = null;
    }
 
    /**
     * Plot equation.
     *
     * @param {Object} data  {beam: Beam, load: float, equation: Function}
     *   equation(x) must return {x, y}
     */
    plot(data) {
        var canvas = document.getElementById(this.container);
        if (!canvas) {
            console.warn('AnalysisPlotter: canvas #' + this.container + ' not found');
            return;
        }
 
        /* ── Determine total beam length and sample points ─────────────── */
        var beam      = data.beam;
        var equation  = data.equation;
        var L1        = beam.primarySpan  || 0;
        var L2        = isNaN(beam.secondarySpan) ? 0 : (beam.secondarySpan || 0);
        var totalLen  = L1 + L2;
 
        if (totalLen <= 0) {
            console.warn('AnalysisPlotter: totalLen is 0, skipping plot');
            return;
        }
 
        /* Sample 200 evenly-spaced points along the beam */
        var SAMPLES = 200;
        var labels  = [];
        var values  = [];
 
        for (var i = 0; i <= SAMPLES; i++) {
            var x   = (i / SAMPLES) * totalLen;
            var pt  = equation(x);
            labels.push(parseFloat(x.toFixed(4)));
            values.push(parseFloat((pt.y || 0).toFixed(6)));
        }
 
        /* ── Derive chart meta from container id ───────────────────────── */
        var meta = AnalysisPlotter._meta(this.container);
 
        /* ── Destroy previous chart instance ───────────────────────────── */
        if (this._chart) {
            this._chart.destroy();
            this._chart = null;
        }
 
        /* ── Zero-baseline area fill config ────────────────────────────── */
        var ctx = canvas.getContext('2d');
 
        /* Gradient fill */
        var gradient = ctx.createLinearGradient(0, 0, 0, canvas.height || 300);
        gradient.addColorStop(0,   meta.colorFill0);
        gradient.addColorStop(1,   meta.colorFill1);
 
        /* ── Build chart ────────────────────────────────────────────────── */
        this._chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label:           meta.label,
                    data:            values,
                    borderColor:     meta.borderColor,
                    borderWidth:     2,
                    backgroundColor: gradient,
                    fill:            'origin',
                    pointRadius:     0,
                    tension:         0.3
                }]
            },
            options: {
                responsive: true,
                animation:  { duration: 400 },
                plugins: {
                    title: {
                        display:  true,
                        text:     meta.title,
                        font:     { size: 14, weight: 'bold' },
                        padding:  { bottom: 8 }
                    },
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: function (ctx) {
                                return ctx.parsed.y.toFixed(3) + ' ' + meta.unit;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        type:   'linear',
                        title:  { display: true, text: 'Position x (m)' },
                        ticks:  { maxTicksLimit: 11 }
                    },
                    y: {
                        title: { display: true, text: meta.yLabel }
                    }
                }
            }
        });
 
        /* Add support-line annotations */
        AnalysisPlotter._drawSupportLines(canvas, this._chart, L1, L2, totalLen);
    }
 
    /* ── Static helpers ─────────────────────────────────────────────────── */
 
    static _meta(id) {
        if (id.indexOf('deflection') !== -1) {
            return {
                title:       'Deflection Diagram',
                label:       'Deflection',
                unit:        'mm',
                yLabel:      'Deflection δ (mm)',
                borderColor: '#2563eb',
                colorFill0:  'rgba(37,99,235,0.25)',
                colorFill1:  'rgba(37,99,235,0.03)'
            };
        }
        if (id.indexOf('shear') !== -1) {
            return {
                title:       'Shear Force Diagram',
                label:       'Shear Force',
                unit:        'kN',
                yLabel:      'Shear Force V (kN)',
                borderColor: '#16a34a',
                colorFill0:  'rgba(22,163,74,0.25)',
                colorFill1:  'rgba(22,163,74,0.03)'
            };
        }
        /* default: bending moment */
        return {
            title:       'Bending Moment Diagram',
            label:       'Bending Moment',
            unit:        'kNm',
            yLabel:      'Bending Moment M (kNm)',
            borderColor: '#dc2626',
            colorFill0:  'rgba(220,38,38,0.25)',
            colorFill1:  'rgba(220,38,38,0.03)'
        };
    }
 
    /**
     * Draw vertical dashed lines at the support positions after the chart renders.
     * Uses a tiny delay so Chart.js finishes laying out the canvas first.
     */
    static _drawSupportLines(canvas, chart, L1, L2, totalLen) {
        /* nothing to do for single-span */
        if (L2 <= 0) return;
 
        setTimeout(function () {
            var ctx   = canvas.getContext('2d');
            var xAxis = chart.scales.x;
            var yAxis = chart.scales.y;
 
            if (!xAxis || !yAxis) return;
 
            /* pixel position of the intermediate support B (x = L1) */
            var xPx = xAxis.getPixelForValue(L1);
 
            ctx.save();
            ctx.setLineDash([5, 4]);
            ctx.strokeStyle = 'rgba(100,100,100,0.55)';
            ctx.lineWidth   = 1.5;
            ctx.beginPath();
            ctx.moveTo(xPx, yAxis.top);
            ctx.lineTo(xPx, yAxis.bottom);
            ctx.stroke();
            ctx.restore();
        }, 50);
    }
}