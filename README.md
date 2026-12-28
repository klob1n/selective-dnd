# SelectiveDND

SelectiveDND is a Vencord plugin that sets your Discord status to Do Not Disturb
while selected games are running.

## Configure

Open **Settings > Vencord > Plugins > SelectiveDND**. Type one or more game names
in the Games field and separate each game with a comma. The list starts empty.

As you type, suggestions are filtered by the beginning of the current name. They
come from games Discord has seen or games added to Registered Games. Selecting a
suggestion inserts the full name and adds `, ` so you can continue with another
game. Name matching ignores capitalization, spaces, and punctuation, so entries
such as `Aim Lab` and `Aimlabs` match one another. Matching tolerates small
differences between a saved name and Discord's running game name.

## Status behavior

When a selected game starts, the plugin saves your current status and switches
to Do Not Disturb. **Set DND when Invisible** controls whether it may switch
from Invisible to Do Not Disturb. This option is on by default. When the last
selected game closes, the plugin restores the saved status unless you changed
your status manually in the meantime.

## Compatibility

Game detection uses Discord's internal `RunningGameStore`. Discord updates may
change this interface. Suggestions include games Discord has seen or registered;
launch a game or add it to Registered Games if it does not appear.

## Disclaimer

To be transparent, this plugin was fully coded by AI, and I have no clue what
half of the code even does. I just let this get coded because I play a lot of
GD and hate it when a random ass Discord sound fucks up my run. However, I'm a
lazy piece of shit and don't want to do two extra clicks to put myself on/off DND
every time I open and close GD. Basically, I enslaved poor ChatGPT to make this
customizable, so anyone can easily use it for their specific games without
coding it themselves. So have fun ig!

## Build

Vencord is not modular, so you need to build it from source to add custom plugins.

- **First-time setup:** Follow the [official custom plugins guide](https://docs.vencord.dev/installing/custom-plugins/).
- **Installing userplugins:** See the [Vencord Discord tutorial in #userplugins](https://discord.com/channels/1015060230222131221/1257038407503446176).
- **Video tutorial:** [How To Install Custom Plugins on Vencord (YouTube)](https://www.youtube.com/watch?v=3anTy0EdvsE).

The Discord tutorial explains how to add community-made plugins to the
`src/userplugins` folder, build Vencord, and keep plugins up to date.

