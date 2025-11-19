require('dotenv').config();
const { Client, GatewayIntentBits, REST, Routes, EmbedBuilder } = require('discord.js');
const Parser = require('rss-parser');
const cron = require('node-cron');

const parser = new Parser({
    headers: { 'User-Agent': 'AstronomyBot (Discord Bot)' }
});

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages
    ]
});

const FEEDS = process.env.FEEDS.split(",");
const CHANNEL_ID = process.env.CHANNEL_ID;
const MAX_ITEMS = parseInt(process.env.MAX_ITEMS || "5");

// Récupère les news depuis les flux RSS
async function fetchAstronomyNews() {
    let allItems = [];
    for (const feed of FEEDS) {
        try {
            const data = await parser.parseURL(feed.trim());
            allItems.push(...data.items);
        } catch (err) {
            console.error(`Erreur RSS (${feed}):`, err.message);
        }
    }
    return allItems.slice(0, MAX_ITEMS);
}

// Envoie les news dans le salon
async function postNews(channel) {
    const news = await fetchAstronomyNews();

    if (!news.length) {
        channel.send("⚠️ Aucune actualité disponible pour le moment.");
        return;
    }

    const embed = new EmbedBuilder()
        .setTitle("🛰️ Dernières actualités en astronomie")
        .setColor("DarkBlue")
        .setTimestamp();

    news.forEach((item, i) => {
        embed.addFields({
            name: `${i + 1}. ${item.title}`,
            value: item.link || "Aucun lien"
        });
    });

    channel.send({ embeds: [embed] });
}

// Commandes slash
const commands = [
    {
        name: "news",
        description: "Voir les dernières actualités en astronomie"
    }
];

client.once("ready", async () => {
    console.log(`Bot connecté : ${client.user.tag}`);

    // Enregistrement des commandes
    const rest = new REST({ version: "10" }).setToken(process.env.DISCORD_TOKEN);
    try {
        await rest.put(
            Routes.applicationCommands(process.env.CLIENT_ID),
            { body: commands }
        );
        console.log("Commandes enregistrées !");
    } catch (error) {
        console.error("Erreur commandes:", error);
    }

    const targetChannel = await client.channels.fetch(CHANNEL_ID);
    if (targetChannel) {
        console.log("Salon trouvé, programmation des tâches…");

        // Tâche quotidienne
        cron.schedule(process.env.DAILY_CRON, () => {
            postNews(targetChannel);
        }, { timezone: process.env.TIMEZONE });

        // Tâche hebdomadaire
        cron.schedule(process.env.WEEKLY_CRON, () => {
            postNews(targetChannel);
        }, { timezone: process.env.TIMEZONE });

    } else {
        console.error("❌ Salon introuvable ! Vérifie CHANNEL_ID dans .env");
    }
});

// Gestion de la commande /news
client.on("interactionCreate", async interaction => {
    if (!interaction.isChatInputCommand()) return;

    if (interaction.commandName === "news") {
        await interaction.deferReply(); // répond immédiatement à Discord

        const articles = await fetchAstronomyNews();

        const embed = new EmbedBuilder()
            .setTitle("🛰️ Actualités — Commande /news")
            .setColor("Blue")
            .setTimestamp();

        articles.forEach((item, index) => {
            embed.addFields({
                name: `${index + 1}. ${item.title}`,
                value: item.link
            });
        });

        interaction.editReply({ embeds: [embed] }); // envoie le message final
    }
});

client.login(process.env.DISCORD_TOKEN);
