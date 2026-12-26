-- Appearance: how Summit looks for each user (Settings > Appearance). Kept on
-- the profile so it follows the user across devices; the browser mirrors it
-- in cookies to paint the right colours first.
--
-- The lists below match src/lib/theme.ts and src/lib/appearance.ts. A custom
-- colour is checked for contrast in the app before it is saved; here it only
-- has to be a colour.

alter table public.profiles
  add column theme text not null default 'system'
    check (theme in ('system', 'light', 'dark')),
  add column palette text not null default 'ember'
    check (palette in ('ember', 'juniper', 'lake', 'plum', 'graphite', 'custom')),
  add column background text not null default 'stone'
    check (background in ('stone', 'paper', 'mist', 'sage', 'dune')),
  add column text_size text not null default 'm'
    check (text_size in ('m', 'l', 'xl')),
  add column sky_glow text not null default 'normal'
    check (sky_glow in ('off', 'soft', 'normal', 'strong')),
  add column custom_color text
    check (custom_color ~ '^#[0-9a-f]{6}$'),
  add constraint profiles_custom_palette_has_colour
    check (palette <> 'custom' or custom_color is not null);

grant update (theme, palette, background, text_size, sky_glow, custom_color)
  on public.profiles to authenticated;
