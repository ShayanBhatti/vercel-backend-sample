import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import { ethers, Contract } from "ethers";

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

export const Investment = mongoose.model("Investment", InvestmentSchema);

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


// ✅ Get Only Average Buy Price for Wallet
app.get("/api/investments/average-buy/:wallet", async (req, res) => {
    try {
        const wallet = req.params.wallet.toLowerCase();

        // Fetch all buy transactions for this wallet
        const buyTransactions = await Investment.find({ wallet, type: "buy" });

        if (!buyTransactions.length) {
            return res.json({
                wallet,
                averageBuyPrice: 0,
                message: "No buy transactions found for this wallet",
            });
        }

        // Calculate total USDT spent and total tokens bought
        let totalBuyUSDT = 0;
        let totalTokensBought = 0;

        buyTransactions.forEach((tx) => {
            totalBuyUSDT += tx.usdtAmount;
            totalTokensBought += tx.tokenAmount;
        });

        // Calculate average buy price
        const averageBuyPrice =
            totalTokensBought > 0 ? totalBuyUSDT / totalTokensBought : 0;

        res.json({
            wallet,
            averageBuyPrice,
        });
    } catch (error) {
        console.error("❌ Error fetching average buy price:", error);
        res.status(500).json({ error: "Failed to fetch average buy price" });
    }
});

// ✅ Health Check
app.get("/", (req, res) => {
    res.send("🚀 GoldX Transaction API running successfully!");
});




//////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////
///////////////////// EVENT Listner //////////////////////////
//////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////

// const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
// const goldxAddress = process.env.GOLDX_CONTRACT_ADDRESS;
// const swapAddress = process.env.SWAP_CONTRACT_ADDRESS;
// const goldxABI = [
//     "event Transfer(address indexed from, address indexed to, uint256 value)"
// ];
// const swapABI = [
//     "function currentPrice() public view returns (uint256)"
// ];

// const goldx = new ethers.Contract(goldxAddress, goldxABI, provider);

// // --- Address of your liquidity pool (where sells go)
// const LIQUIDITY_POOL = process.env.LIQUIDITY_POOL?.toLowerCase();

// export const startSellListener = () => {
//     console.log("👂 Sell listener started and running 24/7...");

//     goldx.on("Transfer", async (from, to, value, event) => {
//         try {
//             if (to.toLowerCase() === LIQUIDITY_POOL) {
//                 const tokenAmount = Number(ethers.formatEther(value));

//                 console.log("🔥 Sell detected:", { from, tokenAmount });

//                 const tokenswapContracts = new Contract(
//                     swapAddress,
//                     swapABI,
//                     provider
//                 );

//                 // --- Get price from an API or your contract
//                 const priceAt = await tokenswapContracts.currentPrice();

//                 // --- Save to MongoDB
//                 await Investment.create({
//                     wallet: from?.toLowerCase(),
//                     type: "sell",
//                     priceAt,
//                     usdtAmount: tokenAmount * priceAt,
//                     tokenAmount,
//                 });

//                 console.log("✅ Sell recorded in database");
//             }
//         } catch (err) {
//             console.error("❌ Error processing sell:", err);
//         }
//     });
// };


// ✅ Start Server
const PORT = process.env.PORT || 7438;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));