'use strict';

/** ============================ Beam Analysis Data Type ============================ */

/**
 * Beam material specification.
 *
 * @param {String} name         Material name
 * @param {Object} properties   Material properties {EI : 0, GA : 0, ....}
 */
class Material {
    constructor(name, properties) {
        this.name = name;
        this.properties = properties;
    }
}

/**
 *
 * @param {Number} primarySpan          Beam primary span length
 * @param {Number} secondarySpan        Beam secondary span length
 * @param {Material} material           Beam material object
 */
class Beam {
    constructor(primarySpan, secondarySpan, material) {
        this.primarySpan = primarySpan;
        this.secondarySpan = secondarySpan;
        this.material = material;
    }
}

/** ============================ Beam Analysis Class ============================ */

class BeamAnalysis {
    constructor() {
        this.options = {
            condition: 'simply-supported'
        };

        this.analyzer = {
            'simply-supported': new BeamAnalysis.analyzer.simplySupported(),
            'two-span-unequal': new BeamAnalysis.analyzer.twoSpanUnequal()
        };
    }
    /**
     *
     * @param {Beam} beam
     * @param {Number} load
     */
    getDeflection(beam, load, condition) {
        var analyzer = this.analyzer[condition];

        if (analyzer) {
            return {
                beam: beam,
                load: load,
                equation: analyzer.getDeflectionEquation(beam, load)
            };
        } else {
            throw new Error('Invalid condition');
        }
    }
    getBendingMoment(beam, load, condition) {
        var analyzer = this.analyzer[condition];

        if (analyzer) {
            return {
                beam: beam,
                load: load,
                equation: analyzer.getBendingMomentEquation(beam, load)
            };
        } else {
            throw new Error('Invalid condition');
        }
    }
    getShearForce(beam, load, condition) {
        var analyzer = this.analyzer[condition];

        if (analyzer) {
            return {
                beam: beam,
                load: load,
                equation: analyzer.getShearForceEquation(beam, load)
            };
        } else {
            throw new Error('Invalid condition');
        }
    }
}




/** ============================ Beam Analysis Analyzer ============================ */

/**
 * Available analyzers for different conditions
 */
BeamAnalysis.analyzer = {};

/**
 * Calculate deflection, bending stress and shear stress for a simply supported beam
 *
 * @param {Beam}   beam   The beam object
 * @param {Number}  load    The applied load
 */
BeamAnalysis.analyzer.simplySupported = class {
    constructor() { }

    getDeflectionEquation(beam, load) {
        var w = load;                                    // kN/m
        var L = beam.primarySpan;                        // m
        var EI = beam.material.properties.EI / 1e9;      // kN·m²
        var j2 = beam.material.properties.j2 || 2;

        return function (x) {
            var y = -(w * x * (Math.pow(L, 3) - 2 * L * x * x + Math.pow(x, 3))) / (24 * EI) * j2 * 1000;
            return { x: x, y: y };
        };
    }

    getBendingMomentEquation(beam, load) {
        var w = load;
        var L = beam.primarySpan;

        return function (x) {
            // sagging moment is positive structurally but plotted below axis → negate
            var y = -((w * x / 2) * (L - x));
            return { x: x, y: y };
        };
    }

    getShearForceEquation(beam, load) {
        var w = load;
        var L = beam.primarySpan;

        return function (x) {
            var y = w * L / 2 - w * x;
            return { x: x, y: y };
        };
    }
}; BeamAnalysis.analyzer.twoSpanUnequal = class {
    constructor() { }

    _reactions(beam, load) {
        var w = load;
        var L1 = beam.primarySpan;
        var L2 = beam.secondarySpan;

        var MB = -(w * (Math.pow(L1, 3) + Math.pow(L2, 3))) / (8 * (L1 + L2));
        var RA = w * L1 / 2 + MB / L1;
        var RC = w * L2 / 2 + MB / L2;
        var RB = w * (L1 + L2) - RA - RC;

        return { MB: MB, RA: RA, RB: RB, RC: RC };
    }

    getShearForceEquation(beam, load) {
        var L1 = beam.primarySpan;
        var r = this._reactions(beam, load);
        var RA = r.RA, RB = r.RB;
        var w = load;

        return function (x) {
            var mac = (x > L1) ? RB : 0;
            var y = RA - w * x + mac;
            return { x: x, y: y };
        };
    }

    getBendingMomentEquation(beam, load) {
        var L1 = beam.primarySpan;
        var r = this._reactions(beam, load);
        var RA = r.RA, RB = r.RB;
        var w = load;

        return function (x) {
            var mac = (x > L1) ? RB * (x - L1) : 0;
            var y = RA * x - w * x * x / 2 + mac;
            return { x: x, y: y };
        };
    }

    getDeflectionEquation(beam, load) {
        var w = load;
        var L1 = beam.primarySpan;
        var L2 = beam.secondarySpan;
        var L = L1 + L2;
        var EI = beam.material.properties.EI / 1e9;   // kN·m²
        var j2 = beam.material.properties.j2 || 2;
        var r = this._reactions(beam, load);
        var RA = r.RA, RB = r.RB;

        // Integration constant from y(L)=0
        var C = -(RA * Math.pow(L, 3) / 6 - w * Math.pow(L, 4) / 24 + RB * Math.pow(L2, 3) / 6) / L;

        return function (x) {
            var mac = (x > L1) ? Math.pow(x - L1, 3) : 0;
            var y = (RA * Math.pow(x, 3) / 6 - w * Math.pow(x, 4) / 24 + RB * mac / 6 + C * x) / EI * j2 * 1000;
            return { x: x, y: y };
        };
    }
};
