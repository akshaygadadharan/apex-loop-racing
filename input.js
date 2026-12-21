// input.js — Keyboard (WASD/Arrows), Mobile Touch Controls, Auto-Gas Toggle & Gamepad API polling.
export const keys = { w: false, a: false, s: false, d: false, drift: false, boost: false };
export const touchKeys = { w: false, a: false, s: false, d: false, drift: false, boost: false };
export let autoGas = false;

const keyMap = {
    KeyW: 'w', ArrowUp: 'w',
    KeyA: 'a', ArrowLeft: 'a',
    KeyS: 's', ArrowDown: 's',
    KeyD: 'd', ArrowRight: 'd',
    Space: 'drift',
    ShiftLeft: 'boost', ShiftRight: 'boost'
};

window.addEventListener('keydown', (e) => {
    const k = keyMap[e.code];
    if (k) {
        if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
        keys[k] = true;
    }
});

window.addEventListener('keyup', (e) => {
    const k = keyMap[e.code];
    if (k) keys[k] = false;
});

window.addEventListener('blur', () => resetKeys());

export function setTouchKey(name, pressed) {
    if (name in touchKeys) touchKeys[name] = pressed;
}

export function setAutoGas(enabled) {
    autoGas = !!enabled;
}

export function getEffectiveInput() {
    // Poll first connected Gamepad (Xbox/PS/Bluetooth)
    let gpW = false, gpS = false, gpA = false, gpD = false, gpDrift = false, gpBoost = false;
    if (navigator.getGamepads) {
        const gp = navigator.getGamepads()[0];
        if (gp) {
            const steer = gp.axes[0] || 0;
            if (steer < -0.25) gpA = true;
            if (steer > 0.25) gpD = true;
            gpW = (gp.buttons[7]?.value || 0) > 0.2 || !!gp.buttons[0]?.pressed; // RT / A
            gpS = (gp.buttons[6]?.value || 0) > 0.2 || !!gp.buttons[1]?.pressed; // LT / B
            gpDrift = !!gp.buttons[2]?.pressed || !!gp.buttons[4]?.pressed;      // X / LB
            gpBoost = !!gp.buttons[3]?.pressed || !!gp.buttons[5]?.pressed;      // Y / RB
        }
    }

    return {
        w: autoGas || keys.w || touchKeys.w || gpW,
        s: keys.s || touchKeys.s || gpS,
        a: keys.a || touchKeys.a || gpA,
        d: keys.d || touchKeys.d || gpD,
        drift: keys.drift || touchKeys.drift || gpDrift,
        boost: keys.boost || touchKeys.boost || gpBoost
    };
}

export function resetKeys() {
    Object.keys(keys).forEach(k => { keys[k] = false; });
    Object.keys(touchKeys).forEach(k => { touchKeys[k] = false; });
}
