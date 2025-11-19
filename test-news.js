require('dotenv').config();
const { Client, GatewayIntentBits } = require('discord.js');

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once('ready', async () => {
    console.log(`Bot connecté : ${client.user.tag}`);
    const channel = await client.channels.fetch(process.env.CHANNEL_ID);
    if(channel) {
        console.log(`Salon trouvé : ${channel.name}`);
        channel.send("✅ Test : le bot fonctionne !");
    } else {
        console.log("❌ Salon introuvable !");
    }
    process.exit(); // Quitte le script après le test
});

client.login(process.env.DISCORD_TOKEN);
