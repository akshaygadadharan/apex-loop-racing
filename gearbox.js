// gearbox.js — Fixed Lamborghini Aventador 7-Speed ISR Gearbox.
// Maps speed directly to realistic per-gear RPM bands (1..7 + R) so every gear shifts crisply
// with real torque curves, redline at 8,500 RPM, and anti-flutter shift cooldown.

const GEAR_MAX_SPEED = [0.10, 0.17, 0.24, 0.31, 0.38, 0.46, 0.68]; // 7 forward gears (~48 .. 330 km/h)
const GEAR_TORQUE_MULT = [1.35, 1.18, 1.05, 0.94, 0.85, 0.78, 0.72]; // punchy 1st, tall 7th

const IDLE_RPM = 1100;
const REDLINE_RPM = 8500;
const SHIFT_UP_RPM = 8050;
const SHIFT_DOWN_RPM = 3600;

function torqueFactor(rpm) {
    const t = Math.max(0, Math.min(1, (rpm - IDLE_RPM) / (REDLINE_RPM - IDLE_RPM)));
    // High-revving V12 curve: strong mid-to-top pull
    const peak = 0.65;
    const spread = 0.52;
    const curve = Math.exp(-((t - peak) ** 2) / (2 * spread * spread));
    return 0.5 + 0.5 * curve;
}

export class Gearbox {
    constructor() {
        this.gear = 1;       // 1..7
        this.rpm = IDLE_RPM;
        this.inReverse = false;
        this.shiftCooldown = 0;
    }

    reset() {
        this.gear = 1;
        this.rpm = IDLE_RPM;
        this.inReverse = false;
        this.shiftCooldown = 0;
    }

    // speed: negative = forward, positive = reverse (matching main.js calling gearbox.update(-speed, ...))
    update(speed, throttle, brakeOrReverse) {
        const speedMag = Math.abs(speed);
        const nearStopped = speedMag <= 0.008;

        // Reverse state logic
        if (nearStopped && brakeOrReverse && !throttle) {
            this.inReverse = true;
        } else if ((nearStopped && throttle) || speed < -0.01) {
            this.inReverse = false;
        }

        if (this.shiftCooldown > 0) this.shiftCooldown--;

        if (this.inReverse) {
            const revRatio = Math.min(1, speedMag / 0.14);
            const targetRpm = IDLE_RPM + revRatio * (REDLINE_RPM - IDLE_RPM) * 0.75;
            this.rpm += (targetRpm - this.rpm) * 0.2;
            return {
                force: 0.012,
                gearLabel: 'R',
                rpm: Math.round(this.rpm),
                rpmFraction: Math.max(0, Math.min(1, (this.rpm - IDLE_RPM) / (REDLINE_RPM - IDLE_RPM)))
            };
        }

        // Compute target RPM accurately from current gear's top-speed ceiling
        const gearTop = GEAR_MAX_SPEED[this.gear - 1];
        const ratioInGear = Math.min(1.06, speedMag / gearTop);
        const targetRpm = IDLE_RPM + ratioInGear * (REDLINE_RPM - IDLE_RPM);
        this.rpm += (targetRpm - this.rpm) * 0.22;

        // Crisp auto-shifting (with short cooldown so it never flutters)
        if (this.shiftCooldown <= 0) {
            if (this.rpm >= SHIFT_UP_RPM && this.gear < GEAR_MAX_SPEED.length && throttle) {
                const prevTop = GEAR_MAX_SPEED[this.gear - 1];
                this.gear++;
                const nextTop = GEAR_MAX_SPEED[this.gear - 1];
                // Drop RPM realistically on upshift
                this.rpm = Math.max(IDLE_RPM + 1200, IDLE_RPM + (speedMag / nextTop) * (REDLINE_RPM - IDLE_RPM));
                if (prevTop < nextTop) this.shiftCooldown = 12;
            } else if (this.rpm <= SHIFT_DOWN_RPM && this.gear > 1) {
                this.gear--;
                const nextTop = GEAR_MAX_SPEED[this.gear - 1];
                this.rpm = Math.min(REDLINE_RPM - 300, IDLE_RPM + (speedMag / nextTop) * (REDLINE_RPM - IDLE_RPM));
                this.shiftCooldown = 10;
            }
        }

        const torque = torqueFactor(this.rpm);
        const mult = GEAR_TORQUE_MULT[this.gear - 1];
        const force = 0.0195 * torque * mult;

        return {
            force,
            gearLabel: String(this.gear),
            rpm: Math.round(this.rpm),
            rpmFraction: Math.max(0, Math.min(1, (this.rpm - IDLE_RPM) / (REDLINE_RPM - IDLE_RPM)))
        };
    }
}
