import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();

// ✅ Middleware
app.use(cors({ origin: "*" }));
app.use(express.json());

// ✅ MongoDB Connection
mongoose
    .connect(process.env.MONGO_URI, {
        dbName: "goldxDB",
        useNewUrlParser: true,
        useUnifiedTopology: true,
    })
    .then(() => console.log("✅ MongoDB connected successfully"))
    .catch((err) => console.error("❌ MongoDB connection failed:", err));

// ✅ Schema and Model
const InvestmentSchema = new mongoose.Schema(
    {
        wallet: { type: String, required: true }, // wallet address
        type: { type: String, enum: ["buy", "sell"], required: true }, // buy/sell
        priceAt: { type: Number, required: true }, // price at transaction time
        usdtAmount: { type: Number, required: true }, // USDT spent or received
        tokenAmount: { type: Number, required: true }, // tokens bought/sold
        createdAt: { type: Date, default: Date.now },
    },
    { collection: "investments" }
);

const Investment = mongoose.model("Investment", InvestmentSchema);

// ✅ Save a Transaction (Buy or Sell)
app.post("/api/investments", async (req, res) => {
    try {
        let { wallet, type, priceAt, usdtAmount, tokenAmount } = req.body;

        if (!wallet || !type || !priceAt || !usdtAmount || !tokenAmount) {
            return res.status(400).json({ error: "Missing required fields" });
        }

        // Normalize wallet address
        wallet = wallet.toLowerCase();

        const record = await Investment.create({
            wallet,
            type,
            priceAt,
            usdtAmount,
            tokenAmount,
        });

        res.status(201).json(record);
    } catch (error) {
        console.error("❌ Error saving investment:", error);
        res.status(500).json({ error: "Failed to save investment" });
    }
});


// ✅ Get Summary Stats for Wallet
app.get("/api/investments/summary/:wallet", async (req, res) => {
    try {
        const wallet = req.params.wallet.toLowerCase(); // Normalize for lookup

        const transactions = await Investment.find({ wallet });

        if (!transactions.length) {
            return res.json({
                wallet,
                totalBuyUSDT: 0,
                totalSellUSDT: 0,
                totalTokensBought: 0,
                totalTokensSold: 0,
                averageBuyPrice: 0,
                averageSellPrice: 0,
                netTokens: 0,
                netInvested: 0,
            });
        }

        let totalBuyUSDT = 0,
            totalSellUSDT = 0,
            totalTokensBought = 0,
            totalTokensSold = 0;

        transactions.forEach((tx) => {
            if (tx.type === "buy") {
                totalBuyUSDT += tx.usdtAmount;
                totalTokensBought += tx.tokenAmount;
            } else if (tx.type === "sell") {
                totalSellUSDT += tx.usdtAmount;
                totalTokensSold += tx.tokenAmount;
            }
        });

        const averageBuyPrice =
            totalTokensBought > 0 ? totalBuyUSDT / totalTokensBought : 0;

        const averageSellPrice =
            totalTokensSold > 0 ? totalSellUSDT / totalTokensSold : 0;

        const netTokens = totalTokensBought - totalTokensSold;
        const netInvested = totalBuyUSDT - totalSellUSDT;

        res.json({
            wallet,
            totalBuyUSDT,
            totalSellUSDT,
            totalTokensBought,
            totalTokensSold,
            averageBuyPrice,
            averageSellPrice,
            netTokens,
            netInvested,
        });
    } catch (error) {
        console.error("❌ Error fetching investment summary:", error);
        res.status(500).json({ error: "Failed to calculate summary" });
    }
});

// ✅ Health Check
app.get("/", (req, res) => {
    res.send("🚀 GoldX Transaction API running successfully!");
});

// ✅ Start Server
const PORT = process.env.PORT || 7438;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));