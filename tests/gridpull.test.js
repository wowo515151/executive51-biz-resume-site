"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
require("../site/gridpull.js");

test("CSV parser handles quoted separators, escaped quotes, and blank cells", () => {
  const table = Gridpull.parseCSV('name,value,note\r\n"A, B",12,"x ""quoted"""\r\nC,,last');
  assert.deepEqual(table.columns, ["name", "value", "note"]);
  assert.deepEqual(table.rows, [["A, B", "12", 'x "quoted"'], ["C", "", "last"]]);
});

test("CSV parser removes a UTF-8 BOM from the first header", () => {
  const table = Gridpull.parseCSV("\uFEFFname,value\nQuébec,42");
  assert.deepEqual(table.columns, ["name", "value"]);
  assert.deepEqual(table.rows, [["Québec", "42"]]);
});

test("JSON normalizer unions record columns and fills missing cells", () => {
  const table = Gridpull.normalizeJSON([{ date: "2026-01", value: 2 }, { date: "2026-02", extra: 3 }]);
  assert.deepEqual(table.columns, ["date", "value", "extra"]);
  assert.deepEqual(table.rows[1], ["2026-02", "", "3"]);
});

test("JSON normalizer accepts the CNF result envelope", () => {
  const table = Gridpull.normalizeJSON({ result: [{ food_code: 109, nutrient_value: 12.5 }] });
  assert.deepEqual(table.columns, ["food_code", "nutrient_value"]);
  assert.deepEqual(table.rows, [["109", "12.5"]]);
});

test("JSON normalizer reads nested record results with field metadata", () => {
  const table = Gridpull.normalizeJSON({ success: true, result: { records: [{ date: "2026-01", value: 7 }], fields: [{ id: "date" }, { id: "value" }] } });
  assert.deepEqual(table.columns, ["date", "value"]);
  assert.deepEqual(table.rows, [["2026-01", "7"]]);
});

test("Statistics Canada WDS observations normalize dates and scale values", () => {
  const table = Gridpull.normalizeStatCanWDS([{ status: "SUCCESS", object: {
    productId: 14100287,
    vectorDataPoint: [
      { refPer: "2026-09-01", value: 21000.1, scalarFactorCode: 3 },
      { refPer: "2026-10-01", value: null, scalarFactorCode: 0 }
    ]
  } }], 14100287);
  assert.deepEqual(table.columns, ["Reference period", "Value"]);
  assert.deepEqual(table.rows, [["2026-09-01", "21000100"], ["2026-10-01", ""]]);
  assert.throws(() => Gridpull.normalizeStatCanWDS([{ status: "SUCCESS", object: { productId: 1, vectorDataPoint: [] } }], 14100287), /unexpected data series/);
});

test("Statistics Canada decimal scaling avoids floating-point tails without rounding source precision", () => {
  const table = Gridpull.normalizeStatCanWDS([{ status: "SUCCESS", object: {
    productId: 34100063,
    vectorDataPoint: [
      { refPer: "2020", value: 2107.8, scalarFactorCode: 6 },
      { refPer: "2023", value: 2133.7, scalarFactorCode: 6 },
      { refPer: "2024", value: 4165.4, scalarFactorCode: 6 },
      { refPer: "2025", value: 0.125, scalarFactorCode: 0 },
      { refPer: "2026", value: "-1.25e-3", scalarFactorCode: 0 }
    ]
  } }], 34100063);
  assert.deepEqual(table.rows, [
    ["2020", "2107800000"],
    ["2023", "2133700000"],
    ["2024", "4165400000"],
    ["2025", "0.125"],
    ["2026", "-0.00125"]
  ]);
  assert.throws(() => Gridpull.normalizeStatCanWDS([{ status: "SUCCESS", object: {
    productId: 34100063,
    vectorDataPoint: [{ refPer: "2027", value: "1e-100000000", scalarFactorCode: 0 }]
  } }], 34100063), /cell length limit/);
});

test("Statistics Canada quality and symbol flags remain available alongside chart values", () => {
  const table = Gridpull.normalizeStatCanWDS([{ status: "SUCCESS", object: {
    productId: 27100347,
    vectorDataPoint: [
      { refPer: "2024", value: 50, scalarFactorCode: 6, statusCode: 7, symbolCode: 0 },
      { refPer: "2023", value: null, scalarFactorCode: 6, statusCode: 1, symbolCode: 0 },
      { refPer: "2022", value: 43, scalarFactorCode: 6, statusCode: 5, symbolCode: 3 }
    ]
  } }], 27100347);
  assert.deepEqual(table.rows, [["2022", "43000000"], ["2023", ""], ["2024", "50000000"]]);
  assert.deepEqual(table.quality, [
    { period: "2022", labels: ["quality C (good)", "revised"] },
    { period: "2023", labels: ["not available"] },
    { period: "2024", labels: ["quality E (use with caution)"] }
  ]);
});

test("Statistics Canada WDS table rows are ordered chronologically for the preview", () => {
  const table = Gridpull.normalizeStatCanWDS([{ status: "SUCCESS", object: {
    productId: 17100009,
    vectorDataPoint: [
      { refPer: "2026-07-01", value: 42, scalarFactorCode: 0 },
      { refPer: "2001-10-01", value: 17, scalarFactorCode: 0 },
      { refPer: "2026-04-01", value: 41, scalarFactorCode: 0 }
    ]
  } }], 17100009);
  assert.deepEqual(table.rows, [["2001-10-01", "17"], ["2026-04-01", "41"], ["2026-07-01", "42"]]);
});

test("JSON normalizer preserves cells in uneven array rows", () => {
  const table = Gridpull.normalizeJSON([["Jan", 10], ["Feb", 12, "revised"]]);
  assert.deepEqual(table.columns, ["Column 1", "Column 2", "Column 3"]);
  assert.deepEqual(table.rows, [["Jan", "10", ""], ["Feb", "12", "revised"]]);
});

test("JSON normalizer enforces row and column limits", () => {
  assert.throws(() => Gridpull.normalizeJSON(Array.from({ length: 20001 }, () => ({ value: 1 }))), /row limit/);
  assert.equal(Gridpull.normalizeJSON([[...Array(101).keys()] ]).columns.length, 100);
});

test("public registry exposes only reviewed time-series datasets", () => {
  assert.deepEqual(Gridpull.listSites().map((site) => site.id), ["statcan"]);
  const ids = ["windGeneration", "hydroGeneration", "solarGeneration", "hydroCapacity", "windCapacity", "solarCapacity", "ethanolProduction", "otherRenewableFuelProduction", "bevRegistrations", "solarResearch", "windResearch", "bioEnergyResearch", "smallHydroResearch", "largeHydroResearch", "otherRenewableResearch", "transmissionResearch", "hydrogenFuelCellsResearch", "energyEfficiencyResearch", "phevRegistrations", "biomassGeneration", "nuclearGeneration", "nuclearCapacity", "nuclearCapitalExpenditure", "hydroCapitalExpenditure", "nuclearElectricityOutput", "renewableElectricityOutput", "nuclearElectricityRealGDP", "renewableElectricityRealGDP", "cleanElectricityImports", "cleanElectricityExports"];
  const statcan = Gridpull.listDatasets("statcan");
  assert.deepEqual(statcan.map((dataset) => dataset.id), ids);
  for (const entry of statcan) {
    const { id, request } = entry;
    const dataset = entry;
    assert.ok(dataset, `Statistics Canada ${id} remains an active time series`);
    assert.equal(dataset.fetchURL, "https://www150.statcan.gc.ca/t1/wds/rest/getDataFromCubePidCoordAndLatestNPeriods", `${id} uses the reviewed Statistics Canada endpoint`);
    assert.equal(request.latestN, 100, `${id} keeps the bounded 100-observation request`);
    assert.match(dataset.sourceUrl, /https:\/\/www150\.statcan\.gc\.ca\/t1\/tbl1\/en\/tv\.action\?pid=\d{10}/, `${id} links to its official source table`);
    assert.equal(dataset.verified, true, `${id} has a verified official series identity`);
    assert.equal(dataset.licenseUrl, "https://www.statcan.gc.ca/en/terms-conditions/open-licence", `${id} records the Statistics Canada reuse terms`);
  }
  assert.equal(statcan.find((dataset) => dataset.id === "solarResearch").sourceQualityNote.includes("quality flags"), true, "solar R&D documents source quality flags and gaps");
  assert.equal(statcan.length, 30, "the public registry contains the original ten plus twenty expansion series");
  assert.equal(statcan.find((dataset) => dataset.id === "phevRegistrations").request.coordinate, "1.3.1.1.0.0.0.0.0.0");
  assert.equal(statcan.find((dataset) => dataset.id === "nuclearElectricityRealGDP").unit, "2017 constant Canadian dollars (source scale: millions)");
  assert.equal(statcan.find((dataset) => dataset.id === "cleanElectricityImports").request.coordinate, "1.1.1.4.0.0.0.0.0.0");
  for (const site of Gridpull.listSites()) {
    for (const dataset of Gridpull.listDatasets(site.id)) {
      assert.ok(dataset.timeSeries?.field, `${site.id}/${dataset.id} declares its time axis`);
      assert.ok(dataset.graphableFields.length > 0, `${site.id}/${dataset.id} declares numeric graph measures`);
    }
  }
  assert.throws(() => Gridpull.getInfo("healthcanada", "gouda"), /Unknown data provider/);
  assert.throws(() => Gridpull.getInfo("unknown", "dataset"), /Unknown data provider/);
});

test("time-series validation requires a time axis and numeric measures while allowing declared filters", () => {
  const single = { columns: ["period", "value"], rows: [["2025", "4"], ["2026", "5"]] };
  const multi = { columns: ["period", "actual", "forecast"], rows: [["2025", "4", ""], ["2026", "5", "6"]] };
  const grouped = { columns: ["territory", "year", "value"], rows: [["North", "2025", "4"], ["North", "2026", "5"]] };
  assert.equal(Gridpull.isTimeSeriesTable(single, "period", ["value"]), true);
  assert.equal(Gridpull.isTimeSeriesTable(multi, "period", ["actual", "forecast"]), true);
  assert.equal(Gridpull.isTimeSeriesTable(grouped, "year", ["value"], ["territory"]), true);
  assert.equal(Gridpull.isTimeSeriesTable({ columns: ["category", "value"], rows: [["North", "4"], ["South", "5"]] }, "period", ["value"]), false);
  assert.equal(Gridpull.isTimeSeriesTable({ columns: ["period", "value", "label"], rows: [["2025", "4", "x"]] }, "period", ["value"]), false);
  assert.equal(Gridpull.isTimeSeriesTable({ columns: ["period", "value"], rows: [["2025", "4"], ["2026", "not numeric"]] }, "period", ["value"]), false);
  assert.equal(Gridpull.isTimeSeriesTable({ columns: ["period", "value"], rows: [["not a date", "4"]] }, "period", ["value"]), false);
  assert.equal(Gridpull.isTimeSeriesTable({ columns: ["period", "value"], rows: [["2026-13", "4"]] }, "period", ["value"]), false);
  assert.equal(Gridpull.isTimeSeriesTable({ columns: ["period", "value"], rows: [["2025-02-30", "4"]] }, "period", ["value"]), false);
});

test("generic graphability still requires an approved numeric observation", () => {
  assert.equal(Gridpull.isGraphableTable({ columns: ["food_code", "food_description"], rows: [["109", "Gouda"], ["110", "Cheddar"]] }, []), false);
  assert.equal(Gridpull.isGraphableTable({ columns: ["nutrient_value"], rows: [["label"]] }, ["nutrient_value"]), false);
  assert.equal(Gridpull.isGraphableTable({ columns: ["nutrient_value"], rows: [["12.5"], ["14.3"]] }, ["nutrient_value"]), true);
});

test("Données Québec DataStore normalizer validates the resource and requested columns", () => {
  const request = { resourceId: "resource-1", limit: 100, fields: ["name", "population"] };
  const table = Gridpull.normalizeCKANDatastore({ success: true, result: {
    resource_id: "resource-1", records: [{ name: "Québec", population: "549459", private_email: "excluded" }]
  } }, request);
  assert.deepEqual(table.columns, ["name", "population"]);
  assert.deepEqual(table.rows, [["Québec", "549459"]]);
  assert.throws(() => Gridpull.normalizeCKANDatastore({ success: true, result: { resource_id: "other", records: [] } }, request), /unexpected DataStore/);
  assert.throws(() => Gridpull.normalizeCKANDatastore({ success: true, result: { resource_id: "resource-1", records: Array.from({ length: 101 }, () => ({})) } }, request), /more rows than requested/);
});

test("archived Nova Scotia candidate builds a selected, 100-row Socrata request but remains disabled", async () => {
  const info = Gridpull.getInfo("ns_surface_water_candidate", "surface_water");
  assert.equal(info.dataset.verified, false);
  assert.equal(info.dataset.request.limit, 100);
  const url = Gridpull.buildSocrataURL(info.dataset.fetchURL, info.dataset);
  assert.equal(url.origin, "https://data.novascotia.ca");
  assert.equal(url.pathname, "/resource/bkfi-mjgw.json");
  assert.equal(url.searchParams.get("$limit"), "100");
  assert.equal(url.searchParams.get("$select"), "date,time,station_number,temperature_c,ph,specific_conductance_s_cm,dissolved_oxygen_mg_l");
  assert.equal(url.searchParams.get("$order"), "date DESC,time DESC");
  let requests = 0;
  await assert.rejects(Gridpull.load("ns_surface_water_candidate", "surface_water", { fetch: () => { requests++; throw new Error("network should not be reached"); } }), /not been verified/);
  assert.equal(requests, 0);
});

test("archived Nova Scotia normalizer combines date and time and rejects unsupported rows", () => {
  const request = Gridpull.getInfo("ns_surface_water_candidate", "surface_water").dataset.request;
  const record = (date, time, station = "S1") => ({ date, time, station_number: station, temperature_c: "12.5", ph: "7.1", specific_conductance_s_cm: "0.18", dissolved_oxygen_mg_l: "8.2" });
  const table = Gridpull.normalizeSocrataSurfaceWater([
    record("2026-01-01T00:00:00.000", "12:30 AM"),
    record("2026-01-01T00:00:00.000", "13:45", "S2")
  ], request);
  assert.deepEqual(table.columns, ["Observation period", "station_number", "temperature_c", "ph", "specific_conductance_s_cm", "dissolved_oxygen_mg_l"]);
  assert.deepEqual(table.rows[0], ["2026-01-01T00:30:00", "S1", "12.5", "7.1", "0.18", "8.2"]);
  assert.deepEqual(table.rows[1].slice(0, 2), ["2026-01-01T13:45:00", "S2"]);
  assert.equal(Gridpull.isTimeSeriesTable(table, "Observation period", ["temperature_c", "ph", "specific_conductance_s_cm", "dissolved_oxygen_mg_l"], ["station_number"]), true);
  assert.throws(() => Gridpull.normalizeSocrataSurfaceWater([record("2026-02-30", "13:00")], request), /invalid observation date/);
  assert.throws(() => Gridpull.normalizeSocrataSurfaceWater([record("2026-01-01", "25:00")], request), /invalid observation time/);
  assert.throws(() => Gridpull.normalizeSocrataSurfaceWater(Array.from({ length: 101 }, () => record("2026-01-01", "13:00")), request), /unexpected bounded/);
});

test("withheld provider routes cannot make a network request", async () => {
  let requests = 0;
  for (const [site, dataset] of [["toronto", "indicators"], ["novaScotia", "ozone"], ["ns_surface_water_candidate", "surface_water"]]) {
    await assert.rejects(Gridpull.load(site, dataset, { fetch: () => { requests++; throw new Error("network should not be reached"); } }), /Unknown data provider|Unknown dataset|not been verified/);
  }
  assert.equal(requests, 0);
});

test("cross-sectional dataset routes are absent before any provider request", async () => {
  let requests = 0;
  const fetch = () => { requests++; throw new Error("network should not be reached"); };
  for (const [site, dataset] of [
    ["healthcanada", "gouda"],
    ["healthcanada", "salmon"],
    ["healthcanada", "apple"],
    ["quebec", "municipalities"],
    ["quebec", "finances"]
  ]) {
    await assert.rejects(Gridpull.load(site, dataset, { fetch }), /Unknown data provider|Unknown dataset/, `${site}/${dataset} must not fetch`);
  }
  await assert.rejects(Gridpull.load("healthcanada", "foods", { fetch }), /Unknown data provider|Unknown dataset/);
  assert.equal(requests, 0);
});

test("malformed time-series observations are rejected after normalization", async () => {
  const body = JSON.stringify([{ status: "SUCCESS", object: {
    productId: 25100015, coordinate: "1.1.8.0.0.0.0.0.0.0",
    vectorDataPoint: [{ refPer: "2026-10-01", value: "not-a-number", scalarFactorCode: 0 }]
  } }]);
  const response = {
    ok: true, status: 200,
    headers: { get: (name) => name.toLowerCase() === "content-type" ? "application/json" : null },
    body: new ReadableStream({ start(controller) { controller.enqueue(new TextEncoder().encode(body)); controller.close(); } })
  };
  await assert.rejects(Gridpull.load("statcan", "windGeneration", { fetch: async () => response }), /invalid numeric value/);
});

test("verified Statistics Canada clean-energy dataset uses bounded anonymous WDS POST", async () => {
  let request;
  const body = JSON.stringify([{ status: "SUCCESS", object: {
    productId: 25100015,
    coordinate: "1.1.8.0.0.0.0.0.0.0",
    vectorDataPoint: [{ refPer: "2026-09", value: 3531861, scalarFactorCode: 0, statusCode: 0, symbolCode: 0 }]
  } }]);
  const response = {
    ok: true,
    status: 200,
    headers: { get: (name) => name.toLowerCase() === "content-type" ? "application/json; charset=utf-8" : null },
    body: new ReadableStream({ start(controller) { controller.enqueue(new TextEncoder().encode(body)); controller.close(); } })
  };
  const table = await Gridpull.load("statcan", "windGeneration", { fetch: async (url, options) => { request = { url, options }; return response; } });
  assert.equal(request.url, "https://www150.statcan.gc.ca/t1/wds/rest/getDataFromCubePidCoordAndLatestNPeriods");
  assert.equal(request.options.method, "POST");
  assert.equal(request.options.credentials, "omit");
  assert.equal(request.options.headers["Content-Type"], "application/json");
  assert.deepEqual(JSON.parse(request.options.body), [{ productId: 25100015, coordinate: "1.1.8.0.0.0.0.0.0.0", latestN: 100 }]);
  assert.deepEqual(table.columns, ["Reference period", "Value"]);
  assert.deepEqual(table.rows, [["2026-09", "3531861"]]);
  assert.deepEqual(table.quality, []);
});

test("Statistics Canada series response must echo the exact configured coordinate", async () => {
  let request;
  const body = JSON.stringify([{ status: "SUCCESS", object: { productId: 25100015, coordinate: "1.1.2.0.0.0.0.0.0.0", vectorDataPoint: [{ refPer: "2026-09", value: 25600297, scalarFactorCode: 0 }] } }]);
  const response = {
    ok: true, status: 200,
    headers: { get: (name) => name.toLowerCase() === "content-type" ? "application/json; charset=utf-8" : null },
    body: new ReadableStream({ start(controller) { controller.enqueue(new TextEncoder().encode(body)); controller.close(); } })
  };
  await assert.rejects(Gridpull.load("statcan", "windGeneration", { fetch: async (url, options) => { request = { url, options }; return response; } }), /unexpected data series/);
  assert.equal(request.options.credentials, "omit");
});
