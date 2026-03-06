// Require the necessary discord.js classes
const { Client, Events, GatewayIntentBits } = require('discord.js');
const { LavalinkManager } = require('lavalink-client');

const TOKEN = process.env.DISCORD_TOKEN;
const PREFIX = process.env.PREFIX;

const clientCommands = [
    "play"
];

// Create a new client instance
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildVoiceStates
    ]
});

client.lavalink = new LavalinkManager({
    nodes: [
        {
            host: process.env.LAVA_HOST,
            port: Number(process.env.LAVA_PORT),
            authorization: process.env.LAVA_PASS,
            secure: process.env.LAVA_SECURE === "true"
        }
    ],
    sendToShard: (guildId, payload) => {
        client.guilds.cache.get(guildId)?.shard.send(payload);
    }
});

// When the client is ready, run this code (only once).
// The distinction between `client: Client<boolean>` and `readyClient: Client<true>` is important for TypeScript developers.
// It makes some properties non-nullable.
client.once(Events.ClientReady, async (readyClient) => {
    console.log(`Ready! Logged in as ${readyClient.user.tag}`);
    await client.lavalink.init({ ...readyClient.user });
});

client.lavalink.nodeManager.on("connect", (node) => {
    console.log(`✅ Node connected: ${node.id}`);
});

client.lavalink.nodeManager.on("error", (node, error) => {
    console.log(`❌ Node ${node.id} failed to connect: ${error.message}`);
});

client.on("raw", (d) => client.lavalink.sendRawData(d));

// Log in to Discord with your client's token
client.login(TOKEN);

client.on('messageCreate', async (message) => {
    // TODO: remove this channel restriction
    if (message.channelId !== "581374572067291138") return;
    if (message.author.bot || !message.content.startsWith(PREFIX)) return;

    const args = message.content.slice(PREFIX.length).trim().split(/ +/);
    const command = args.shift().toLowerCase();

    if (!clientCommands.includes(command)) {
        message.reply(`Invalid command: ${command}`);
        return
    }

    if (command === "play") {
        const query = args.join(" ");
        if (!query) {message.reply("Please provide a search term")}

        const userVoiceChannel = message.member.voice.channelId;
        if (!userVoiceChannel) {
            message.reply("join a voice channel first");
            return;
        }
        // THE SAFETY GATE: Check if at least 1 node is connected and usable
        if (!client.lavalink.useable) {
            return message.reply("❌ The music server is still connecting or offline. Please try again in a few seconds.");
        }
        const player = client.lavalink.createPlayer({
            guildId: message.guildId,
            voiceChannelId: userVoiceChannel,
            textChannelId: message.channelId,
            selfDeaf: true
        });

        message.reply(`playing: ${args.join(" ")}`);
        console.log(`playing: ${args.join(" ")}`);
    }
});
