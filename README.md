# lite-computer-mcp

Connects any MCP client to [lite.computer](https://lite.computer), the Mac app
that shows a folder of AI-written HTML pages (a Showspace) as a live gallery, a
graph of the links between pages, and a reader.

The MCP server is built into the app. This package only starts it
(`/Applications/lite.computer.app/Contents/MacOS/lite-computer --mcp-stdio`) and
passes messages through unchanged. It adds nothing, stores nothing and sends
nothing anywhere: the app answers over a private local connection, only to the
Mac account that runs it.

## You need the app

lite.computer is on the App Store: https://apps.apple.com/app/id6829410903

The download is free and includes a 14-day trial of the full app. After that,
one in-app purchase of US$49 unlocks the Mac, iPhone and iPad apps together.
No subscription. Mac: Apple Silicon, macOS 14 or later.

Without the app, this package still starts, offers no tools, and says where to
get the app. With the app installed but closed, the app's own server still
starts, lists its tools, answers `get_guide`, and tells your agent the app was
not open when the connection started.

## Set up

Claude Code:

```sh
claude mcp add --scope user lite-computer -- npx -y lite-computer-mcp
```

Codex:

```sh
codex mcp add lite-computer -- npx -y lite-computer-mcp
```

Hermes Agent:

```sh
hermes mcp add lite-computer --command npx --args -y lite-computer-mcp
```

Claude Desktop, Cursor and other clients:

```json
{"mcpServers":{"lite-computer":{"command":"npx","args":["-y","lite-computer-mcp"]}}}
```

You can also point your client at the app directly, with no package at all:
command `/Applications/lite.computer.app/Contents/MacOS/lite-computer`,
argument `--mcp-stdio`. Every client's setting:
https://lite.computer/help/agent-connection.html

## The twenty-two tools

`get_guide`, `list_vault`, `list_comments`, `mark_comments_done`, `read_file`,
`search`, `get_links`, `get_theme`, `get_diagnostics`, `list_spaces`,
`switch_space`, `open_file`, `set_view`, `list_windows`, `list_displays`,
`open_window`, `explode`, `implode`, `set_sidebar`, `set_presenting`,
`close_tab`, `close_window`. None of them writes, renames or deletes a page.
`mark_comments_done` ticks off the person's comments, only when they tell the
agent to. Reference:
https://lite.computer/help/agent-commands.html

The skill that teaches an agent to write pages for a Showspace:
https://github.com/DustMinerX/lite-computer-agent-kit

## License

MIT. lite.computer is a trademark of Veue Management Corp.
