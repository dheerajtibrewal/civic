# Civic Design System - Complete Token Reference

**Design Theme**: Civic Elegance - "The Digital Town Hall"
**Creative North Star**: An open, sunlit architectural space with editorial authority through intentional asymmetry and tonal layering.

---

## Color Palette

### Primary
- `primary`: `#003364` - Deep authoritative blue (primary actions, branding)
- `primary-container`: `#004a8c` - Slightly lighter for gradients
- `primary-fixed`: `#d5e3ff` - Light tint for backgrounds
- `primary-fixed-dim`: `#a6c8ff` - Medium light for secondary elements
- `on-primary`: `#ffffff` - Text on primary backgrounds

### Secondary
- `secondary`: `#48626e` - Slate gray (supporting accent)
- `secondary-container`: `#cbe7f5` - Light secondary tint
- `on-secondary`: `#ffffff` - Text on secondary backgrounds
- `on-secondary-container`: `#4e6874` - Text on light secondary

### Tertiary
- `tertiary`: `#572500` - Warm brown (accent for status/highlights)
- `tertiary-container`: `#793701` - Darker tertiary
- `on-tertiary`: `#ffffff` - Text on tertiary backgrounds
- `on-tertiary-container`: `#ffa46a` - Text on light tertiary
- `tertiary-fixed`: `#ffdbc8` - Light tertiary tint

### Surfaces
- `surface`: `#f8f9fb` - Base application background
- `surface-bright`: `#f8f9fb` - Same as surface
- `surface-container`: `#eceef0` - Sectioning layer
- `surface-container-low`: `#f2f4f6` - Card backgrounds
- `surface-container-lowest`: `#ffffff` - Highest elevation cards
- `surface-container-high`: `#e6e8ea` - Active/hover states
- `surface-container-highest`: `#e0e3e5` - Pressed states
- `surface-dim`: `#d8dadc` - Dimmed surfaces
- `on-surface`: `#191c1e` - Primary text (never pure black)
- `on-surface-variant`: `#424750` - Secondary text, metadata
- `surface-variant`: `#e0e3e5` - Surface variant
- `outline`: `#727781` - Borders and outlines
- `outline-variant`: `#c2c6d1` - Light outline (use at 15% opacity for ghost borders)

### Error
- `error`: `#ba1a1a` - Error state
- `error-container`: `#ffdad6` - Light error background
- `on-error`: `#ffffff` - Text on error backgrounds
- `on-error-container`: `#93000a` - Text on light error

### Inverse
- `inverse-surface`: `#2d3133` - Dark mode alternative
- `inverse-primary`: `#a6c8ff` - Light primary for dark backgrounds
- `inverse-on-surface`: `#eff1f3` - Light text for dark surfaces

---

## Typography

### Font Families
- **Display & Headlines**: `Manrope` (geometric precision, modern warmth)
- **Body & Labels**: `Inter` (high-legibility, clean San Francisco aesthetic)

### Type Hierarchy

| Token | Font | Size | Weight | Line Height | Letter Spacing | Use Case |
|-------|------|------|--------|-------------|----------------|----------|
| `display-lg` | Manrope | 3.5rem | 700 | 1.1 | -0.02em | Hero statements, empty states |
| `headline-lg` | Manrope | 2.25rem | 700 | 1.2 | 0 | Page titles |
| `headline-md` | Manrope | 1.75rem | 600 | 1.3 | 0 | Section headers |
| `headline-sm` | Manrope | 1.25rem | 600 | 1.4 | 0 | Card titles |
| `title-lg` | Manrope | 1.375rem | 500 | 1.4 | 0.005em | Feature headings |
| `title-md` | Manrope | 1.125rem | 500 | 1.5 | 0.01em | Subheadings |
| `title-sm` | Manrope | 1rem | 500 | 1.5 | 0 | Card labels |
| `body-lg` | Inter | 1rem | 400 | 1.6 | 0.03125em | Long-form content |
| `body-md` | Inter | 0.875rem | 400 | 1.6 | 0.025em | General body text |
| `body-sm` | Inter | 0.75rem | 400 | 1.5 | 0.025em | Helper text, metadata |
| `label-lg` | Inter | 0.875rem | 500 | 1.4 | 0.03125em | Form labels |
| `label-md` | Inter | 0.75rem | 500 | 1.4 | 0.03125em | Field labels |
| `label-sm` | Inter | 0.6875rem | 600 | 1.4 | 0.1em | Micro-copy, uppercase labels |

**Power of Scale**: Create hierarchy through dramatic contrast. Pair `headline-lg` with `body-sm` metadata. Avoid middle-ground sizes.

---

## Spacing System

**Base Unit**: 0.25rem (4px)
**Spacing Scale** (multiples of base unit):
- `1`: 0.25rem
- `2`: 0.5rem
- `3`: 0.75rem
- `4`: 1rem
- `6`: 1.5rem
- `8`: 2rem
- `12`: 3rem
- `16`: 4rem
- `20`: 5rem

**Commonly Used Spacing**:
- **Component Padding**: 1rem (4)
- **Section Padding**: 2rem (8) to 3rem (12)
- **List Item Gap**: 1.4rem (scale 5.5)
- **Card Gap**: 1rem (4)

---

## Border Radius

- `rounded-xs`: 0.25rem (tight, input fields)
- `rounded-sm`: 0.5rem (standard)
- `rounded-md`: 0.75rem (default for cards, buttons)
- `rounded-lg`: 1rem (looser cards, modals)
- `rounded-full`: 9999px (pills, badges)

**Default Component Roundness**: 0.75rem (md)

---

## Shadows & Elevation

### The "No-Line" Rule
**Explicit**: Traditional 1px solid borders are prohibited for sectioning content. Boundaries must be defined **solely through background color shifts**.

### Tonal Layering
Create depth through surface hierarchy instead of shadows:
- Place `surface-container-lowest` (#fff) on `surface-container-low` (#f2f4f6)
- Creates a "natural lift" without visual noise

### Ambient Shadows (when required)
- **Box Shadow**: `0px 20px 40px rgba(25, 28, 30, 0.06)`
- **Blur Radius**: 20-40px
- **Opacity**: 6% (use `on-surface` color at 6% opacity)
- **Effect**: Looks like ambient occlusion, not a drop shadow

### Ghost Border (accessibility fallback)
- **Color**: `outline-variant` (#c2c6d1)
- **Opacity**: 15%
- **Width**: 1px
- **Use Case**: Only if contrast testing requires a border

---

## Component Patterns

### Buttons

#### Primary Button
```
Background: Gradient from primary (#003364) → primary-container (#004a8c) at 135°
Text: on-primary (#ffffff)
Padding: 0.75rem 1.5rem (vertical × horizontal)
Border Radius: 0.75rem
Font: label-md, 500 weight

Hover: Increase elevation through subtle shadow
Focus: Add 2px outline using primary
```

#### Secondary Button
```
Background: surface-container-high (#e6e8ea)
Text: on-surface (#191c1e)
Padding: 0.75rem 1.5rem
Border Radius: 0.75rem
Border: None

Hover: Transition to surface-container-highest (#e0e3e5)
```

### Input Fields
```
Container: surface-container-low (#f2f4f6)
Border: None (no lines!)
Padding: 0.75rem 1rem
Border Radius: 0.5rem
Font: body-md, Inter

Labels: label-md above input (never inside)
Label Color: on-surface-variant (#424750)

Focus State:
  Background: surface-container-lowest (#ffffff)
  Border: 1px primary (#003364) at 20% opacity (ghost border)
  Outline: 2px primary (#003364) at 30% opacity
```

### Cards & Lists
```
Card Background: surface-container-lowest (#ffffff)
Border Radius: 0.75rem
Padding: 1.5rem
Shadow: Ambient shadow (6% opacity) OR tonal lift

List Item Separation:
  - NO divider lines
  - Use spacing scale 4 (1.4rem) vertical gap
  - For complex data: alternate surface vs surface-container-low (striped effect)

Card Titles: headline-sm (1.25rem) in on-surface
Card Body: body-md in on-surface-variant
```

### Chips/Status Indicators
```
Padding: 0.5rem 1rem
Border Radius: 9999px (full pill shape)
Font: label-sm
Icon: 4px dot

Resolved: on-secondary-container text on secondary-container
In-Progress: on-tertiary-container text on tertiary-container
Urgent: on-error-container text on error-container
```

### The "Civic Pulse" Progress Ring
```
Outer Ring: secondary-container (#cbe7f5)
Progress Stroke: primary (#003364)
Ring Thickness: ~4-8px
Center Text: title-sm percentage in on-surface
Diameter: 120px (flexible)
```

### Glassmorphism (Floating Elements)
```
Background: surface-container-lowest (#ffffff) at 60% opacity
Backdrop Filter: blur(20px)
Border: 1px outline-variant (#c2c6d1) at 10% opacity (inner stroke)
Shadow: Ambient shadow (6% opacity)
```

---

## Layout Patterns

### The "Editorial Asymmetry" Rule
- Align primary content to 12-column grid
- Allow hero imagery/data visualizations to **bleed off edges** or **overlap containers**
- Right margin ≠ Left margin (create intentional imbalance)

### "Space as Structure"
- If two elements feel cluttered → increase spacing to scale 6 (1.5rem)
- If still cramped → check spacing scale 8 (2rem)
- Only add visual dividers if spacing doesn't solve it

### Section Padding
- Desktop: 3rem (12) horizontal, 2rem (8) vertical
- Breathing room between major sections: 4rem (16)

---

## Do's and Don'ts

### ✅ Do
- **Embrace Asymmetry**: Different margins on left vs right
- **Layer Surfaces**: Stack containers by moving up the surface scale
- **Use "Space as Structure"**: Whitespace is a design material
- **Dramatic Typography Contrast**: Mix headline-lg with body-sm
- **Soft Text**: Always use on-surface (#191c1e), never pure black

### ❌ Don't
- **No Heavy Shadows**: Max opacity 10% (kills the Apple-inspired lightness)
- **No Pure Black**: Always use on-surface (#191c1e)
- **No Default Borders**: If reaching for 1px solid, re-evaluate background colors
- **No Middle-Ground Sizes**: Either authoritative anchor or functional detail
- **No Standard Tooltips**: Use surface-dim with on-surface text, 200ms fade-in

---

## Tailwind Configuration Tokens

These should be added to `tailwind.config.ts`:

```typescript
module.exports = {
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#003364',
          50: '#e8f1ff',
          100: '#d5e3ff',
          200: '#a6c8ff',
          300: '#8ebbff',
          400: '#4953bc',
          500: '#095fae', // surface tint
          600: '#004a8c',
          700: '#004786',
          800: '#001c3b',
          900: '#000767',
          container: '#004a8c',
        },
        secondary: {
          DEFAULT: '#48626e',
          50: '#f8fbfd',
          100: '#eef9fc',
          200: '#cbe7f5',
          300: '#afcbd8',
          400: '#7f9aab',
          500: '#48626e',
          600: '#304a55',
          700: '#021f29',
          container: '#cbe7f5',
        },
        tertiary: {
          DEFAULT: '#572500',
          50: '#ffe8d8',
          100: '#ffdbc8',
          200: '#ffb68b',
          300: '#ffa46a',
          400: '#753400',
          500: '#572500',
          600: '#452000',
          700: '#321300',
          container: '#793701',
        },
        surface: {
          DEFAULT: '#f8f9fb',
          bright: '#f8f9fb',
          container: {
            DEFAULT: '#eceef0',
            low: '#f2f4f6',
            lowest: '#ffffff',
            high: '#e6e8ea',
            highest: '#e0e3e5',
          },
          dim: '#d8dadc',
          variant: '#e0e3e5',
        },
        error: {
          DEFAULT: '#ba1a1a',
          50: '#fdf8f7',
          100: '#ffdad6',
          200: '#ffb4ab',
          300: '#ff8a80',
          400: '#fb6b5f',
          500: '#ba1a1a',
          600: '#93000a',
          container: '#ffdad6',
        },
        outline: {
          DEFAULT: '#727781',
          variant: '#c2c6d1',
        },
      },
      fontFamily: {
        manrope: ['Manrope', 'sans-serif'],
        inter: ['Inter', 'sans-serif'],
      },
      fontSize: {
        'display-lg': ['3.5rem', { lineHeight: '1.1', letterSpacing: '-0.02em' }],
        'headline-lg': ['2.25rem', { lineHeight: '1.2' }],
        'headline-md': ['1.75rem', { lineHeight: '1.3' }],
        'headline-sm': ['1.25rem', { lineHeight: '1.4' }],
        'title-lg': ['1.375rem', { lineHeight: '1.4', letterSpacing: '0.005em' }],
        'title-md': ['1.125rem', { lineHeight: '1.5', letterSpacing: '0.01em' }],
        'title-sm': ['1rem', { lineHeight: '1.5' }],
        'body-lg': ['1rem', { lineHeight: '1.6', letterSpacing: '0.03125em' }],
        'body-md': ['0.875rem', { lineHeight: '1.6', letterSpacing: '0.025em' }],
        'body-sm': ['0.75rem', { lineHeight: '1.5', letterSpacing: '0.025em' }],
        'label-lg': ['0.875rem', { lineHeight: '1.4', letterSpacing: '0.03125em' }],
        'label-md': ['0.75rem', { lineHeight: '1.4', letterSpacing: '0.03125em' }],
        'label-sm': ['0.6875rem', { lineHeight: '1.4', letterSpacing: '0.1em' }],
      },
      borderRadius: {
        xs: '0.25rem',
        sm: '0.5rem',
        md: '0.75rem',
        lg: '1rem',
      },
      spacing: {
        // Using standard Tailwind scale, but document custom values
        // scale-3 = 0.75rem, scale-4 = 1rem, scale-5 = 1.25rem, scale-6 = 1.5rem, etc.
      },
      boxShadow: {
        ambient: '0px 20px 40px rgba(25, 28, 30, 0.06)',
      },
    },
  },
};
```

---

## Component Library Checklist

Implement in order:

1. **Primitives**
   - [ ] Button (Primary, Secondary, Tertiary variants)
   - [ ] Input (text, email, password with focus states)
   - [ ] Textarea (with character counter)
   - [ ] Select/Dropdown
   - [ ] Checkbox
   - [ ] Radio Button
   - [ ] Toggle Switch

2. **Layout**
   - [ ] Navbar (sticky, with logo + nav items)
   - [ ] Footer
   - [ ] Container (responsive with gutters)
   - [ ] Grid (12-column)

3. **Cards & Containers**
   - [ ] Card (standard, elevated, outlined)
   - [ ] Stats Card (number + label + trend)
   - [ ] Feature Card (icon + heading + description)
   - [ ] Timeline Item

4. **Feedback**
   - [ ] Badge/Chip (with status colors)
   - [ ] Progress Ring (Civic Pulse)
   - [ ] Toast Notification
   - [ ] Alert Box

5. **Data Display**
   - [ ] Table (with striped rows, no dividers)
   - [ ] List Item
   - [ ] Empty State

6. **Forms**
   - [ ] Form Field Wrapper
   - [ ] Label + Input group
   - [ ] File Upload (drag & drop)
   - [ ] Multi-step Form Wrapper

---

## Reference Material

**Design Theme Document**: Civic Elegance in Stitch project metadata
**Typography Fonts**: Download Manrope and Inter from Google Fonts
**Color Inspiration**: "The Digital Town Hall" - sunlit, open, authoritative
