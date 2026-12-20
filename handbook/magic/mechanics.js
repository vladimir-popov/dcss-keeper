(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.MagicMechanics = api;
})(typeof window === 'undefined' ? globalThis : window, function () {
  'use strict';

  const LEVEL_DIFFICULTY = [0, 3, 15, 35, 70, 100, 150, 200, 260, 340];
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const trunc = Math.trunc;

  function scaledSkill(value, scale) {
    return trunc(value * scale + 1e-8);
  }

  function skillPower(schoolSkills, spellcasting) {
    const schoolUnits = schoolSkills.map(skill => scaledSkill(skill, 200));
    const schoolAverage = schoolUnits.length
      ? trunc(schoolUnits.reduce((sum, value) => sum + value, 0) / schoolUnits.length)
      : 0;
    return schoolAverage + scaledSkill(spellcasting, 50);
  }

  function calcSpellSlots(xl, spellcasting, usedLevels = 0) {
    const experienceLevel = clamp(trunc(Number(xl) || 1), 1, 27);
    const skill = clamp(Number(spellcasting) || 0, 0, 27);
    const total = Math.min(experienceLevel - 1 + trunc(skill * 2 + 1e-8), 99);
    const used = clamp(trunc(Number(usedLevels) || 0), 0, 99);
    return { total, used, available: Math.max(0, total - used) };
  }

  function stepdownSpellPower(powerCentis) {
    const input = powerCentis * 10;
    let result = input;
    if (input >= 50000)
      result = trunc(50000 * Math.log2(1 + input / 50000));
    result = Math.min(result, 200000);
    return trunc(result / 1000);
  }

  function calcSpellPower(input) {
    const xl = clamp(trunc(input.xl || 1), 1, 27);
    if (input.chaosEisegesis)
      return { power: 15 + xl * 5, steps: [`Chaos Eisegesis: 15 + 5 × XL (${xl})`] };

    const schools = input.schoolSkills || [];
    const spellcasting = Number(input.spellcasting) || 0;
    const intelligence = trunc(Number(input.intelligence) || 0);
    let power = skillPower(schools, spellcasting);
    const steps = [`Навыки школ и Spellcasting: ${power} centis`];

    if (input.divineExegesis) {
      power += scaledSkill(spellcasting, 200);
      steps.push(`Divine Exegesis: +${scaledSkill(spellcasting, 200)} centis`);
    }
    power = trunc(power * intelligence / 10);
    steps.push(`После Intelligence ${intelligence}: ${power} centis`);

    const enhancer = clamp(trunc(input.enhancer || 0), -3, 3);
    if (enhancer > 0) {
      for (let i = 0; i < enhancer; i++) power = trunc(power * 15 / 10);
    } else {
      for (let i = 0; i > enhancer; i--) power = trunc(power / 2);
    }
    steps.push(`После enhancer ${enhancer}: ${power} centis`);

    const wild = clamp(trunc(input.wild || 0), 0, 3);
    const subdued = clamp(trunc(input.subdued || 0), 0, 3);
    power = trunc(power * (10 + 3 * wild) / (10 + 3 * subdued));
    steps.push(`После Wild/Subdued Magic: ${power} centis`);

    const augmentation = clamp(trunc(input.augmentation || 0), 0, 3);
    power = trunc(power * (10 + 4 * augmentation) / 10);
    steps.push(`После Augmentation ${augmentation}: ${power} centis`);

    const horror = clamp(trunc(input.horror || 0), 0, 100);
    if (horror) {
      const denominator = 10 + trunc(horror * 3 / 2);
      power = trunc(power * 10 / denominator);
      steps.push(`После Horror penalty ${horror}: ${power} centis`);
    }

    if (input.enkindled && !input.divineExegesis) {
      power = trunc((power + xl * 300) * 3 / 2);
      steps.push(`После Enkindled и XL ${xl}: ${power} centis`);
    }

    if (input.commandArmour) {
      const factor = input.fortressCrab ? 20 : 10;
      const armour = scaledSkill(Number(input.armourSkill) || 0, factor);
      power = trunc(power * (270 + armour) / 270);
      steps.push(`После Command armour: ${power} centis`);
    }

    power = stepdownSpellPower(power);
    steps.push(`После diminishing-returns stepdown: ${power}`);
    const cap = clamp(trunc(input.cap ?? 0), 0, 200);
    if (cap > 0) {
      power = Math.min(power, cap);
      steps.push(`После Power Cap ${cap}: ${power}`);
    }
    if (input.diminished) {
      power = trunc(power / 2);
      steps.push(`После Diminished Spells: ${power}`);
    }
    const walls = clamp(trunc(input.walls || 0), 0, 20);
    if (walls) {
      power = trunc(power * (100 - walls * 5) / 100);
      steps.push(`После Claustrophobia (${walls} walls): ${power}`);
    }
    return { power, steps };
  }

  function tetrahedral(value) {
    return value <= 0 ? 0 : value * (value + 1) * (value + 2) / 6;
  }

  function displayedFailure(raw) {
    if (raw <= 0) return 0;
    if (raw >= 100) return trunc((raw + 100) / 2);
    const outcomes = 101 * 101 * 100;
    const target = raw * 3;
    let successfulOutcomes;
    if (target <= 100) {
      successfulOutcomes = tetrahedral(target);
    } else if (target <= 200) {
      successfulOutcomes = tetrahedral(target)
        - 2 * tetrahedral(target - 101) - tetrahedral(target - 100);
    } else {
      successfulOutcomes = outcomes - tetrahedral(300 - target);
    }
    return Math.max(1, trunc(100 * successfulOutcomes / outcomes));
  }

  function calcArmourShieldPenalty(input) {
    const strength = clamp(trunc(input.strength || 1), 1, 99);
    const bodyEr = clamp(trunc(input.bodyEr || 0), 0, 40);
    const shieldEr = clamp(trunc(input.shieldEr || 0), 0, 20);
    const sturdyFrame = clamp(trunc(input.sturdyFrame || 0), 0, 3);
    const armourSkill = scaledSkill(Number(input.armourSkill) || 0, 10);
    const shieldsSkill = scaledSkill(Number(input.shieldsSkill) || 0, 10);
    const bodyBase = Math.max(0, bodyEr - 2 * sturdyFrame);
    const bodyAdjusted = trunc(2 * bodyBase * bodyBase * (450 - armourSkill) * 100
      / (5 * (strength + 3)) / 450);
    const shieldAdjusted = trunc(2 * shieldEr * shieldEr * (270 - shieldsSkill) * 100
      / (25 + 5 * strength) / 270);
    let bodyPenalty = Math.max(19 * bodyAdjusted, 0);
    if (input.runicMagic) bodyPenalty = trunc(bodyPenalty / 4);
    const combined = Math.max(bodyPenalty + 19 * shieldAdjusted, 0);
    return { penalty: trunc(combined / 100), bodyBase, bodyAdjusted, shieldAdjusted };
  }

  function calcFailure(input) {
    const level = clamp(trunc(input.level || 1), 0, 9);
    const spellcasting = Number(input.spellcasting) || 0;
    const schools = input.schoolSkills || [];
    const intelligence = trunc(Number(input.intelligence) || 0);
    const armour = input.armourProfile
      ? calcArmourShieldPenalty(input.armourProfile)
      : { penalty: trunc(Number(input.armourPenalty) || 0) };
    let chance = 60 - trunc(skillPower(schools, spellcasting) * 6 / 100)
      - intelligence * 2;
    if (!input.enkindled) chance += armour.penalty;
    chance += LEVEL_DIFFICULTY[level];
    chance = Math.min(chance, 400);
    const beforePolynomial = chance;
    let raw = trunc((((chance + 426) * chance + 82670) * chance + 7245398) / 262144);
    raw = Math.max(raw, 0);
    const afterPolynomial = raw;
    raw -= 2 * clamp(trunc(input.subdued || 0), 0, 3);
    raw += 4 * clamp(trunc(input.wild || 0), 0, 3);
    raw += 4 * clamp(trunc(input.antiWizardry || 0), 0, 3);
    if (input.energyArmour) raw += 10;
    if (input.vertigo) raw += 7;
    const afterModifiers = raw;

    let reducer = clamp(trunc(input.successMultiplier ?? 100), 0, 100);
    const wizardry = clamp(trunc(input.wizardry || 0), 0, 100);
    if (wizardry > 0) reducer = trunc(reducer * 6 / (7 + wizardry));
    raw = trunc(raw * reducer / 100);
    if (input.enkindled) raw = trunc(raw * 3 / 4) - 5;
    raw = clamp(raw, 0, 100);
    const armourSteps = input.armourProfile
      ? [`Body base ${armour.bodyBase}; body adjusted ${armour.bodyAdjusted}; shield adjusted ${armour.shieldAdjusted}`]
      : [];
    return {
      raw,
      displayed: displayedFailure(raw),
      steps: [
        ...armourSteps,
        `Armour/Shield penalty: ${armour.penalty}${input.enkindled ? ' (не добавлен: Enkindled)' : ''}`,
        `До ограничения: ${beforePolynomial}; после верхнего cap 400 — ${chance}`,
        `После кубического полинома: ${afterPolynomial}`,
        `После mutations/status/energy armour: ${afterModifiers}`,
        `fail_reduce ${reducer}% (включая ${wizardry} Wizardry): raw failure ${raw}`,
        `UI-процент из трёх бросков: ${displayedFailure(raw)}%`
      ]
    };
  }

  function setupPage() {
    if (typeof document === 'undefined') return;
    const ids = id => document.getElementById(id);
    const valueControls = [...document.querySelectorAll('.value-control')];
    const checkboxes = [...document.querySelectorAll('#power-calculator input[type="checkbox"], #failure-calculator input[type="checkbox"]')];

    const readProfile = () => ({
      schoolSkills: [Number(ids('power-schools').value)],
      spellcasting: Number(ids('power-spellcasting').value),
      intelligence: Number(ids('power-intelligence').value)
    });
    const readPower = profile => ({
      ...profile,
      enhancer: Number(ids('power-enhancer').value),
      wild: Number(ids('power-wild').value),
      subdued: Number(ids('power-subdued').value),
      augmentation: Number(ids('power-augmentation').value),
      horror: Number(ids('power-horror').value),
      cap: Number(ids('power-cap-input').value),
      xl: Number(ids('power-xl').value),
      armourSkill: Number(ids('power-armour-skill').value),
      walls: Number(ids('power-walls').value),
      divineExegesis: ids('power-divine-exegesis').checked,
      chaosEisegesis: ids('power-chaos-eisegesis').checked,
      enkindled: ids('power-enkindled').checked,
      commandArmour: ids('power-command').checked,
      fortressCrab: ids('power-crab').checked,
      diminished: ids('power-diminished').checked
    });
    const readFailure = profile => ({
      ...profile,
      level: Number(ids('fail-level').value),
      armourProfile: {
        bodyEr: Number(ids('fail-body-er').value),
        shieldEr: Number(ids('fail-shield-er').value),
        strength: Number(ids('fail-strength').value),
        armourSkill: Number(ids('fail-armour-skill').value),
        shieldsSkill: Number(ids('fail-shields-skill').value),
        sturdyFrame: Number(ids('fail-sturdy').value),
        runicMagic: ids('fail-runic').checked
      },
      subdued: Number(ids('fail-subdued').value),
      wild: Number(ids('fail-wild').value),
      antiWizardry: Number(ids('fail-anti').value),
      successMultiplier: Number(ids('fail-reducer').value),
      wizardry: Number(ids('fail-wizardry').value),
      energyArmour: ids('fail-energy').checked,
      vertigo: ids('fail-vertigo').checked,
      enkindled: ids('fail-enkindled').checked
    });
    const setSteps = (element, steps) => {
      element.replaceChildren(...steps.map(step => {
        const li = document.createElement('li');
        li.textContent = step;
        return li;
      }));
    };
    const update = () => {
      try {
        const profile = readProfile();
        const power = calcSpellPower(readPower(profile));
        ids('power-result').textContent = `Spell Power: ${power.power}`;
        setSteps(ids('power-steps'), power.steps);
        const failure = calcFailure(readFailure(profile));
        ids('failure-result').textContent = `Показываемый Failure: ${failure.displayed}% (raw ${failure.raw}/100)`;
        setSteps(ids('failure-steps'), failure.steps);
        const slots = calcSpellSlots(
          ids('slots-xl').value, ids('slots-spellcasting').value, ids('slots-used').value
        );
        ids('spell-slots-result').textContent = `Всего: ${slots.total} · занято: ${slots.used} · свободно: ${slots.available}`;
        ids('power-schools').setAttribute('aria-invalid', 'false');
      } catch (error) {
        ids('power-result').textContent = error.message;
        ids('failure-result').textContent = error.message;
        ids('power-schools').setAttribute('aria-invalid', 'true');
        ids('power-steps').replaceChildren();
        ids('failure-steps').replaceChildren();
      }
    };
    for (const control of valueControls) {
      const field = control.querySelector('input[type="number"]');
      const slider = control.querySelector('input[type="range"]');
      const sync = (source, target, clampToRange) => {
        if (source.value === '') return;
        const min = Number(field.min);
        const max = Number(field.max);
        const step = Number(field.step) || 1;
        let value = Number(source.value);
        if (!Number.isFinite(value)) return;
        if (clampToRange) {
          value = Math.max(min, Math.min(max, value));
          value = min + Math.round((value - min) / step) * step;
        }
        const decimals = (String(step).split('.')[1] || '').length;
        value = Number(value.toFixed(Math.min(decimals, 6)));
        target.value = String(value);
        source.value = String(value);
        update();
      };
      field.addEventListener('input', () => sync(field, slider, true));
      field.addEventListener('change', () => sync(field, slider, true));
      slider.addEventListener('input', () => sync(slider, field, true));
      slider.addEventListener('change', () => sync(slider, field, true));
      sync(field, slider, true);
    }
    for (const checkbox of checkboxes) {
      checkbox.addEventListener('change', update);
    }
    update();
  }

  setupPage();
  return { calcArmourShieldPenalty, calcFailure, calcSpellPower, calcSpellSlots, displayedFailure, skillPower, stepdownSpellPower };
});
