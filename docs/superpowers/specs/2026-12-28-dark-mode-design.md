# Dark mode, and buttons under Settings

**Why:** easier on the eyes, and easier to read and tap on a phone.

**What:** Settings has three rows of two buttons: Use Weapon (Left, Right), New Fight (Left, Right) and
Dark Mode (Off, On). The current choice is filled and bold. With Dark Mode on, the character, action and chat
panels are plain black instead of the pattern of the zone, and the dropdowns are dark. It works at once, stays on
from zone to zone, is off at first, and is kept in the browser like the other settings.

**Not:** the login page, the page with only the chat, the manual and FAQ; the text colours and the direction signs.

**Approaches:** plain black (chosen by the owner: most readable) or a dimmed pattern (keeps the look of the zones,
but text stays on a pattern). A class on each panel with CSS (chosen: the code that sets the pattern stays as it is)
or another list of pictures (does not reach the dropdowns).

**Parts:** `inter8.js` has the setting, the buttons and `darkMode()`, which puts the class `dark` on the panels;
`phoneCss()` in `phone.js` has the look, for both versions. `game.php` and `gamenobg.php` call it for the chat.

**Tests (`tests/play.js`), on each device:** off at first; On turns the three panels and the dropdown black at once;
it stays after walking, in a fight and after logging in again; Off brings the pattern back; the page still fits.
