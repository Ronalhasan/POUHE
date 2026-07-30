/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = 3000;

app.use(express.json());

const CONFIG_FILE = path.join(process.cwd(), "supabase_config.json");

// Load config helper
function getSupabaseConfig() {
  let url = process.env.VITE_SUPABASE_URL || "";
  let anonKey = process.env.VITE_SUPABASE_ANON_KEY || "";

  if (fs.existsSync(CONFIG_FILE)) {
    try {
      const data = JSON.parse(fs.readFileSync(CONFIG_FILE, "utf-8"));
      if (data.supabaseUrl) url = data.supabaseUrl;
      if (data.supabaseAnonKey) anonKey = data.supabaseAnonKey;
    } catch (e) {
      console.error("Failed to parse config file:", e);
    }
  }

  return { supabaseUrl: url, supabaseAnonKey: anonKey };
}

// 1. GET /api/config
app.get("/api/config", (req, res) => {
  res.json(getSupabaseConfig());
});

// 2. POST /api/config
app.post("/api/config", (req, res) => {
  const { supabaseUrl, supabaseAnonKey } = req.body;
  const config = {
    supabaseUrl: supabaseUrl?.trim() || "",
    supabaseAnonKey: supabaseAnonKey?.trim() || "",
  };

  try {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), "utf-8");
    // Also inject into process.env so it's available in this run
    process.env.VITE_SUPABASE_URL = config.supabaseUrl;
    process.env.VITE_SUPABASE_ANON_KEY = config.supabaseAnonKey;
    res.json({ success: true, ...config });
  } catch (err: any) {
    res.status(500).json({ error: "Failed to write config file", message: err.message });
  }
});

const ACCOUNTS_FILE = path.join(process.cwd(), "accounts_config.json");

// Load accounts helper
function getAccountsConfig() {
  if (fs.existsSync(ACCOUNTS_FILE)) {
    try {
      return JSON.parse(fs.readFileSync(ACCOUNTS_FILE, "utf-8"));
    } catch (e) {
      console.error("Failed to parse accounts config file:", e);
    }
  }
  return {};
}

// 2a. GET /api/accounts
app.get("/api/accounts", (req, res) => {
  res.json(getAccountsConfig());
});

// 2b. POST /api/accounts
app.post("/api/accounts", (req, res) => {
  try {
    fs.writeFileSync(ACCOUNTS_FILE, JSON.stringify(req.body, null, 2), "utf-8");
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: "Failed to write accounts config file", message: err.message });
  }
});

// 3. API Health Route
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

async function start() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

start();
