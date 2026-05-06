(function () {
  const schema = {
    accounts: "++id,type,name,institution,accountNumber,currency,openingBalance,currentBalance,createdAt,updatedAt",
    stocks: "++id,symbol,name,sector,exchange,accountId,quantity,avgPrice,currentPrice,priceSource,lastPriceFetchedAt,createdAt,updatedAt",
    mutualFunds: "++id,scheme,amc,folio,accountId,units,avgNav,currentNav,goalId,createdAt,updatedAt",
    bonds: "++id,type,issuer,accountId,couponRate,maturityDate,currentValue,createdAt,updatedAt",
    transactions: "++id,type,assetClass,assetId,accountId,symbol,date,quantity,price,amount,charges,category,createdAt,updatedAt",
    dividends: "++id,stockId,accountId,symbol,date,amount,createdAt",
    interests: "++id,bondId,accountId,date,amount,createdAt",
    properties: "++id,name,type,location,purchasePrice,currentValue,rentalIncome,emi,createdAt,updatedAt",
    insurance: "++id,type,insuredName,relation,provider,policyNumber,premiumDate,dueDate,premium,coverage,nominee,createdAt,updatedAt",
    vehicles: "++id,name,type,registration,currentValue,createdAt,updatedAt",
    gold: "++id,itemName,type,grams,buyPricePerGram,currentPricePerGram,purchaseDate,location,notes,createdAt,updatedAt",
    expenses: "++id,type,vehicleId,accountId,date,category,amount,notes,createdAt,updatedAt",
    loans: "++id,direction,personName,relation,principal,outstanding,interestRate,startDate,dueDate,status,notes,createdAt,updatedAt",
    goals: "++id,name,type,targetAmount,currentAmount,targetDate,monthlySip,expectedReturn,inflation,stepUp,createdAt,updatedAt",
    testimonials: "++id,year,title,achievement,remarks,goalsPlan,mood,createdAt,updatedAt",
    reminders: "++id,type,title,dueDate,relatedTable,relatedId,status,createdAt,updatedAt",
    documents: "++id,name,type,relatedTable,relatedId,dataUrl,createdAt",
    backups: "++id,name,createdAt,size"
  };
  const schemaV1 = Object.assign({}, schema, {
    stocks: "++id,symbol,name,sector,accountId,quantity,avgPrice,currentPrice,createdAt,updatedAt",
    insurance: "++id,type,provider,policyNumber,dueDate,premium,coverage,nominee,createdAt,updatedAt"
  });
  delete schemaV1.loans;
  delete schemaV1.testimonials;
  delete schemaV1.gold;
  const schemaV2 = Object.assign({}, schema, {
    insurance: "++id,type,provider,policyNumber,dueDate,premium,coverage,nominee,createdAt,updatedAt"
  });
  delete schemaV2.loans;
  delete schemaV2.testimonials;
  delete schemaV2.gold;
  const schemaV3 = Object.assign({}, schema);
  delete schemaV3.gold;

  const db = window.Dexie ? new Dexie("WealthOSDB") : createNativeDb("WealthOSDB", schema);
  if (window.Dexie) {
    db.version(1).stores(schemaV1);
    db.version(2).stores(schemaV2);
    db.version(3).stores(schemaV3);
    db.version(4).stores(schema);
  }
  else document.getElementById("offlineWarning")?.classList.remove("hidden");

  const tables = ["accounts", "stocks", "mutualFunds", "bonds", "transactions", "dividends", "interests", "properties", "insurance", "vehicles", "gold", "expenses", "loans", "goals", "testimonials", "reminders", "documents", "backups"];

  function stamp(record, isNew) {
    const now = new Date().toISOString();
    return Object.assign({}, record, { updatedAt: now }, isNew ? { createdAt: now } : {});
  }

  async function add(table, record) {
    return db[table].add(stamp(record, true));
  }

  async function update(table, id, patch) {
    return db[table].update(Number(id), stamp(patch, false));
  }

  async function remove(table, id) {
    return db[table].delete(Number(id));
  }

  async function all(table) {
    return db[table].toArray();
  }

  async function get(table, id) {
    return db[table].get(Number(id));
  }

  async function exportAll() {
    const data = {};
    for (const table of tables) data[table] = await db[table].toArray();
    return { app: "Wealth Tracker", version: 1, exportedAt: new Date().toISOString(), data };
  }

  async function importAll(payload) {
    if (!payload || !payload.data) throw new Error("Invalid Wealth Tracker backup file.");
    await db.transaction("rw", tables.map(t => db[t]), async () => {
      for (const table of tables) {
        if (!Array.isArray(payload.data[table])) continue;
        await db[table].clear();
        if (payload.data[table].length) await db[table].bulkPut(payload.data[table]);
      }
    });
  }

  async function reset() {
    await db.transaction("rw", tables.map(t => db[t]), async () => {
      for (const table of tables) await db[table].clear();
    });
  }

  async function seedIfEmpty() {
    if (await db.accounts.count()) return;
    const bankId = await add("accounts", { type: "Bank", name: "Primary Savings", institution: "Local Bank", currency: "INR", openingBalance: 250000, currentBalance: 310000 });
    const dematId = await add("accounts", { type: "Stock Broker", name: "Main Brokerage", institution: "Broker", clientId: "CLIENT-001", dpId: "DP-001", currency: "INR", openingBalance: 0, currentBalance: 0 });
    const mfId = await add("accounts", { type: "Mutual Fund Folio", name: "Growth Folio", institution: "AMC", currency: "INR", openingBalance: 0, currentBalance: 0 });
    await add("stocks", { symbol: "INFY", name: "Infosys", sector: "IT", exchange: "NSE", accountId: dematId, quantity: 40, avgPrice: 1420, currentPrice: 1580, priceSource: "manual" });
    await add("stocks", { symbol: "HDFCBANK", name: "HDFC Bank", sector: "Financials", exchange: "NSE", accountId: dematId, quantity: 30, avgPrice: 1510, currentPrice: 1665, priceSource: "manual" });
    await add("mutualFunds", { scheme: "Nifty 50 Index Fund", amc: "Index AMC", folio: "FOL-001", accountId: mfId, units: 850, avgNav: 42, currentNav: 51 });
    await add("bonds", { type: "FD", issuer: "Local Bank", accountId: bankId, couponRate: 7.1, maturityDate: "2027-04-01", currentValue: 200000 });
    await add("properties", { name: "Home", type: "Apartment", location: "Bengaluru", purchasePrice: 6500000, currentValue: 8200000, rentalIncome: 0, emi: 45000 });
    await add("insurance", { type: "Health", insuredName: "Family", relation: "Family", provider: "Care", policyNumber: "HLT-1001", premiumDate: "2026-12-10", dueDate: "2026-12-10", premium: 22000, coverage: 1000000, nominee: "Family" });
    await add("vehicles", { name: "Car", type: "Car", registration: "KA-00-AB-0000", currentValue: 550000 });
    await add("goals", { name: "Emergency Fund", type: "Emergency fund", targetAmount: 1000000, currentAmount: 420000, targetDate: "2027-12-31", monthlySip: 25000, expectedReturn: 7, inflation: 6, stepUp: 5 });
    await add("transactions", { type: "Income", assetClass: "Cash", accountId: bankId, date: WealthOS.format.today(), amount: 120000, category: "Salary", notes: "Monthly salary" });
    await add("transactions", { type: "Expense", assetClass: "Cash", accountId: bankId, date: WealthOS.format.today(), amount: 52000, category: "Household", notes: "Monthly expenses" });
  }

  window.WealthOS = window.WealthOS || {};
  window.WealthOS.db = { db, tables, add, update, remove, all, get, exportAll, importAll, reset, seedIfEmpty };

  function createNativeDb(name, stores) {
    const tableNames = Object.keys(stores);
    let openPromise;

    function open() {
      if (openPromise) return openPromise;
      openPromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(name, 4);
        request.onupgradeneeded = event => {
          const database = event.target.result;
          tableNames.forEach(table => {
            if (!database.objectStoreNames.contains(table)) {
              const store = database.createObjectStore(table, { keyPath: "id", autoIncrement: true });
              stores[table].split(",").map(part => part.trim()).filter(part => part && part !== "++id").forEach(index => {
                try { store.createIndex(index, index, { unique: false }); } catch (error) {}
              });
            }
          });
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      return openPromise;
    }

    function req(request) {
      return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    }

    async function store(table, mode) {
      const database = await open();
      return database.transaction(table, mode || "readonly").objectStore(table);
    }

    function api(table) {
      return {
        add: async record => req((await store(table, "readwrite")).add(record)),
        update: async (id, patch) => {
          const objectStore = await store(table, "readwrite");
          const existing = await req(objectStore.get(Number(id)));
          if (!existing) return 0;
          await req(objectStore.put(Object.assign({}, existing, patch, { id: Number(id) })));
          return 1;
        },
        delete: async id => req((await store(table, "readwrite")).delete(Number(id))),
        get: async id => req((await store(table)).get(Number(id))),
        count: async () => req((await store(table)).count()),
        clear: async () => req((await store(table, "readwrite")).clear()),
        bulkPut: async records => {
          const objectStore = await store(table, "readwrite");
          await Promise.all((records || []).map(record => req(objectStore.put(record))));
        },
        toArray: async () => {
          const objectStore = await store(table);
          if (objectStore.getAll) return req(objectStore.getAll());
          return new Promise((resolve, reject) => {
            const rows = [];
            const cursor = objectStore.openCursor();
            cursor.onsuccess = event => {
              const current = event.target.result;
              if (!current) return resolve(rows);
              rows.push(current.value);
              current.continue();
            };
            cursor.onerror = () => reject(cursor.error);
          });
        },
        where: index => ({
          equals: value => ({
            toArray: async () => {
              const objectStore = await store(table);
              const source = objectStore.indexNames.contains(index) ? objectStore.index(index) : objectStore;
              return new Promise((resolve, reject) => {
                const rows = [];
                const cursor = source.openCursor(IDBKeyRange.only(value));
                cursor.onsuccess = event => {
                  const current = event.target.result;
                  if (!current) return resolve(rows);
                  rows.push(current.value);
                  current.continue();
                };
                cursor.onerror = () => reject(cursor.error);
              });
            }
          })
        })
      };
    }

    const nativeDb = {
      transaction: async (_mode, _stores, callback) => callback()
    };
    tableNames.forEach(table => { nativeDb[table] = api(table); });
    return nativeDb;
  }
})();
