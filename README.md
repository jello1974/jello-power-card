<p align="center">
  <img src="images/icon-256.png" width="96" alt="Jello Power Card logo">
</p>

<h1 align="center">Jello Power Card</h1>

<p align="center">
  <img src="images/demo.gif" alt="Jello Power Card animated demo" width="640">
</p>

A dependency-free Lovelace card for Home Assistant that shows the power draw of
your breakers / circuits (or any `W` sensors) as animated, color-coded tiles.

- Continuous **green → yellow → orange → red** color based on load
- Animations that scale with consumption (pulsing icon, flowing load bar, blinking when near max)
- Optional **hero ring gauge** for the total consumption
- Optional small **voltage (V)** and **current (A)** chips per tile, also animated
- Groups (e.g. *Ground floor*, *Upstairs*), automatic sorting by power
- Automatic names and icons (breaker / socket / light / AC / TV / UPS ...)
- **Visual editor** – no YAML required
- No dependencies (no Mushroom, auto-entities or card-mod needed)

## Screenshots

| Dark | Light |
| --- | --- |
| <img src="images/preview-dark.png" width="420"> | <img src="images/preview-light.png" width="420"> |

| Mobile | Load colors |
| --- | --- |
| <img src="images/preview-mobile.png" width="260"> | <img src="images/colors.png" width="560"> |

## Installation

### HACS (custom repository)

1. HACS → ⋮ → **Custom repositories**
2. Repository: `https://github.com/jello1974/jello-power-card`, category: **Dashboard**
3. Install **Jello Power Card** and reload the browser (Ctrl+F5)

### Manual

1. Copy `jello-power-card.js` to `/config/www/`
2. Settings → Dashboards → ⋮ → Resources → add `/local/jello-power-card.js` as **JavaScript Module**

## Usage

Add a card, search for **Jello Power Card** and use the visual editor, or use YAML:

```yaml
type: custom:jello-power-card
title: Power per breaker
main_entity: sensor.house_power
main_name: House
main_max: 6000
columns: 3
max: 2000
sort: true
entities:
  - entity: sensor.living_outlets_power
    name: Living outlets
    group: Ground floor
  - entity: sensor.kitchen_lights_power
    group: Ground floor
    voltage_entity: sensor.kitchen_lights_voltage
    current_entity: sensor.kitchen_lights_current
    current_max: 10
  - entity: sensor.ev_charger_power
    name: EV charger
    group: Garage
    max: 7000
    exclude_from_sum: true
  - sensor.upstairs_ac_power
```

### Card options

| Option | Default | Description |
| --- | --- | --- |
| `title` | `Power per breaker` | Card title (`''` hides the header). Texts are in English, or Romanian when HA's language is `ro` |
| `entities` | – | List of entity ids or objects (see below) |
| `main_entity` | – | Total power sensor shown as a large ring gauge |
| `main_name` | friendly name | Label for the hero |
| `main_max` | `6000` | Power (W) at which the ring is full |
| `columns` | `3` | Tiles per row (1 or 2 on small screens) |
| `max` | `2000` | Power (W) at which a tile is fully red |
| `min_active` | `5` | Below this (W) a tile is considered idle (gray) |
| `hot_at` | `0.85` | Load ratio from which a tile starts blinking |
| `sort` | `false` | Sort tiles by power (descending) inside each group |
| `show_bar` | `true` | Show the load bar at the bottom of each tile |
| `animations` | `true` | Enable / disable all animations |
| `strip` | `siguranta` | Word removed from automatic names |
| `show_extras` | `true` | Show the voltage / current chips (when sensors are set) |
| `voltage_nominal` | `230` | Nominal voltage (V) used to color the voltage chip |
| `current_max` | `16` | Current (A) at which the chip's load line is full |
| `main_voltage_entity` | – | Voltage sensor shown as a chip in the hero |
| `main_current_entity` | – | Current sensor shown as a chip in the hero |
| `main_current_max` | `32` | Current (A) at which the hero chip's line is full |

### Entity options

| Option | Description |
| --- | --- |
| `entity` | Entity id (required) |
| `name` | Custom name |
| `icon` | Custom icon (e.g. `mdi:fridge`) |
| `group` | Group heading the tile is placed under |
| `max` | Per-entity override of `max` |
| `min_active` | Per-entity override of `min_active` |
| `voltage_entity` | Optional voltage sensor (V) shown as a small chip |
| `current_entity` | Optional current sensor (A) shown as a small chip |
| `current_max` | Per-entity override of `current_max` |
| `exclude_from_sum` | Do not include this entity in the sum shown in the header |

The voltage chip turns amber outside ±10 % of `voltage_nominal` and blinks red
outside ±15 %; it is dimmed when the circuit reads ~0 V. The current chip pulses
faster and fills its line as the current approaches `current_max`.

Sensors reporting `kW` or `MW` are converted automatically. Animations are
disabled automatically when the device uses *reduce motion*.

## Migrating from `breaker-power-card`

The old type `custom:breaker-power-card` still works as an alias. Change it to
`custom:jello-power-card` when convenient.

## License

MIT
