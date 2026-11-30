"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const site = path.resolve(__dirname, "..", "site");
const read = (name) => fs.readFileSync(path.join(site, name), "utf8");
require("../site/gridpull.js");
const activePages = ["DataWindGeneration.html", "DataHydroGeneration.html", "DataSolarGeneration.html", "DataHydroCapacity.html", "DataWindCapacity.html", "DataSolarCapacity.html", "DataEthanolProduction.html", "DataOtherRenewableFuelProduction.html", "DataBEVRegistrations.html", "DataSolarEnergyRAndD.html", "DataWindRAndD.html", "DataBioEnergyRAndD.html", "DataSmallHydroRAndD.html", "DataLargeHydroRAndD.html", "DataOtherRenewableRAndD.html", "DataTransmissionDistributionStorageRAndD.html", "DataHydrogenFuelCellsRAndD.html", "DataEnergyEfficiencyRAndD.html", "DataPHEVRegistrations.html", "DataBiomassGeneration.html", "DataNuclearGeneration.html", "DataNuclearCapacity.html", "DataNuclearCapitalExpenditure.html", "DataHydroCapitalExpenditure.html", "DataNuclearElectricityOutput.html", "DataRenewableElectricityOutput.html", "DataNuclearElectricityRealGDP.html", "DataRenewableElectricityRealGDP.html", "DataCleanElectricityImports.html", "DataCleanElectricityExports.html"];

test("every shipped HTML page uses the single shared accessible ad component", () => {
  const pages = fs.readdirSync(site).filter((name) => name.endsWith(".html"));
  const component = read("site-ad.js");
  const stylesheet = read("site.css");
  assert.equal(pages.length, 38, "the active site has the expected public HTML pages");
  for (const name of pages) {
    const html = read(name);
    const expectedAdSlots = name === "alberta-managed-ai-companies.html" ? 2 : 1;
    assert.equal((html.match(/<site-ad\b/g) || []).length, expectedAdSlots, `${name} has the expected shared ad slots`);
    assert.equal((html.match(/site-ad\.js/g) || []).length, 1, `${name} loads the shared ad source once`);
    assert.ok(html.indexOf("<site-ad") < html.indexOf("<footer"), `${name} places the ad before its footer`);
    if (name === "alberta-managed-ai-companies.html") assert.match(html, /<site-ad class="site-ad-slot managed-directory-top-ad"><\/site-ad>\s*<ol class="directory-list managed-company-list"/, "the second directory ad appears directly above the company list");
    if (/^Data/.test(name)) assert.match(html, /<site-ad class="graph-ad-panel"><\/site-ad>/, `${name} keeps the existing graph ad placement`);
    else assert.match(html, /<site-ad class="site-ad-slot"><\/site-ad>/, `${name} places its ad at the bottom of main`);
  }
  assert.match(component, /Cost effective agent operation for coding, web pages, research\. Executive51 can also run apps so it can perform almost any form of computer work\./, "the centralized copy matches the requested message");
  const adDescriptionStyle = stylesheet.match(/\.site-ad p\s*\{([^}]*)\}/)?.[1] || "";
  assert.match(adDescriptionStyle, /margin:\s*0\s*;/, "the ad description keeps its normal paragraph margin");
  assert.doesNotMatch(adDescriptionStyle, /max-width/, "the ad description can use the full panel width");
  assert.match(component, /aria-labelledby/);
  assert.match(component, /createElement\("aside"\)/, "the rendered ad is a semantic complementary region");
  assert.match(component, /AD_COPY/);
});

test("shared ad component renders its centralized values into an accessible DOM", () => {
  class ElementStub {
    constructor(tagName) { this.tagName = tagName; this.children = []; this.attributes = {}; }
    append(...children) { this.children.push(...children); }
    setAttribute(name, value) { this.attributes[name] = value; }
  }
  class HTMLElementStub extends ElementStub {
    constructor() { super("site-ad"); this.dataset = {}; }
  }
  const registry = new Map();
  const context = {
    HTMLElement: HTMLElementStub,
    document: { createElement: (tagName) => new ElementStub(tagName) },
    customElements: { define: (name, constructor) => registry.set(name, constructor), get: (name) => registry.get(name) }
  };
  vm.runInNewContext(read("site-ad.js"), context);
  const slot = new (registry.get("site-ad"))();
  slot.connectedCallback();

  const [aside] = slot.children;
  assert.equal(aside.tagName, "aside");
  assert.equal(aside.attributes["aria-labelledby"], "site-ad-label");
  const [label, heading, description] = aside.children;
  assert.equal(label.textContent, "Advertisement");
  assert.equal(label.id, aside.attributes["aria-labelledby"]);
  assert.equal(heading.children[0].textContent, "Executive51");
  assert.equal(heading.children[0].href, "index.html");
  assert.equal(description.textContent, "Cost effective agent operation for coding, web pages, research. Executive51 can also run apps so it can perform almost any form of computer work.");
});

test("graph directory links only providers with reviewed time-series datasets", () => {
  const graph = read("graph.html");
  assert.deepEqual([...graph.matchAll(/href="(Site[^\"]+\.html)"/g)].map((match) => match[1]), ["SiteStatisticsCanada.html"]);
  for (const [provider, expectedPages] of [["SiteStatisticsCanada.html", activePages]]) {
    const html = read(provider);
    const links = [...html.matchAll(/href="(Data[^\"]+\.html)"/g)].map((match) => match[1]);
    assert.deepEqual(links, expectedPages, `${provider} lists only eligible time-series pages`);
    for (const name of links) {
      const dataPage = read(name);
      const description = dataPage.match(/<p class="graph-description" data-dataset-description>(.*?)<\/p>/)?.[1];
      assert.ok(description && html.includes(description), `${provider} includes ${name}'s page description`);
      assert.match(dataPage, /data-dataset-source href="https:\/\//, `${name} links to its official source`);
    }
  }
  assert.equal(fs.readdirSync(site).some((name) => /^(?:SiteHealthCanada|SiteNovaScotia)\.html$/.test(name)), false, "withheld providers are not shipped");
});

test("all public graph pages declare a time axis and numeric measures", () => {
  const pages = ["SiteStatisticsCanada.html"].flatMap((name) => [...read(name).matchAll(/href="(Data[^\"]+\.html)"/g)].map((match) => match[1]));
  assert.deepEqual(pages, activePages);
  for (const name of activePages) {
    const html = read(name);
    for (const marker of ["data-site=", "data-dataset=", "data-dataset-description", "grid-graph data-time-series=\"true\"", "data-time-field=", "graph-ad-panel", "data-load-dataset", "<footer"]) assert.ok(html.includes(marker), `${name} includes ${marker}`);
    assert.match(html, /data-graphable-y="[A-Za-z0-9_,]+"/);
    const newSeries = activePages.slice(10).includes(name);
    const expectedTypes = newSeries ? "line,bar,scatter" : "line,bar,area,scatter,heatmap";
    assert.ok(html.includes(`data-graph-types="${expectedTypes}"`), `${name} exposes only chart choices supported by its time cadence and series shape`);
    assert.match(html, /data-default-type="line"/, `${name} defaults to a line chart`);
    assert.match(html, /GridGraph\.[a-f0-9]{7}\.js/, `${name} uses the revised versioned graph component`);
    const cacheVersion = newSeries ? "clean-energy-expansion-20261130" : "clean-energy-20261130";
    assert.ok(html.includes(`gridpull.js?v=${cacheVersion}`), `${name} cache-busts the strict loader`);
    assert.ok(html.includes(`graph-data.js?v=${cacheVersion}`), `${name} cache-busts the page controller`);
  }
  assert.match(read("DataWindGeneration.html"), /data-dataset="windGeneration"/);
  assert.match(read("DataWindGeneration.html"), /data-measure-label="Megawatt-hours \(MWh\)"/);
  assert.match(read("DataHydroCapacity.html"), /data-measure-label="Kilowatts \(kW\)"/);
  assert.match(read("DataBEVRegistrations.html"), /does not measure electricity use, emissions, or the operating fleet/);
  assert.match(read("DataSolarEnergyRAndD.html"), /data-source-quality/);
  assert.match(read("DataSolarEnergyRAndD.html"), /data-dataset="solarResearch"/);
  assert.match(read("DataOtherRenewableFuelProduction.html"), /not an emissions or lifecycle-carbon measure/);
  assert.match(read("index.html"), /href="graph\.html">Browse clean-energy graphs/, "homepage links visitors to the graph directory");
  assert.match(read("index.html"), /interactive charts for selected Canadian renewable and nuclear electricity generation and capacity, renewable fuels, vehicle registrations, business R&amp;D, capital spending, economic output, real GDP, and clean-electricity trade from Statistics Canada/i, "homepage describes the expanded clean-energy graph coverage");
  assert.doesNotMatch(read("index.html"), /Données Québec/, "homepage does not imply the retired provider coverage");
  assert.equal(/href="Data[^\"]+\.html"/.test(read("index.html")), false, "homepage does not link directly to dataset pages");
  assert.equal(/graph\.html/.test(read("site-nav.js")), false, "shared navigation remains free of a graph link");
});

test("withheld and unverified routes stay hidden and disabled", () => {
  const graphData = read("graph-data.js");
  const loader = read("gridpull.js");
  const component = read("GridGraph.6bf43e7.js");
  assert.ok(graphData.includes("This page is disabled because its dataset does not meet the reviewed time-series requirements."));
  assert.ok(loader.includes("Only reviewed time-series datasets can be graphed"));
  assert.ok(loader.includes("isTimeSeriesTable(table"));
  assert.ok(component.includes('this.getAttribute("data-time-series") !== "true"'));
  assert.ok(component.includes("TIME_SERIES_TYPES"));
  const expectedFiles = new Set([...activePages, "SiteStatisticsCanada.html"]);
  const dataAndProviderPages = fs.readdirSync(site).filter((file) => /^(?:Data|Site).*\.html$/.test(file));
  assert.deepEqual(dataAndProviderPages.sort(), [...expectedFiles].sort(), "only reviewed providers and datasets ship");
  for (const [siteId, datasetId] of [["healthcanada", "gouda"], ["quebec", "municipalities"], ["quebec", "finances"], ["novaScotia", "ozone"], ["toronto", "indicators"]]) {
  assert.throws(() => global.Gridpull.getInfo(siteId, datasetId), /Unknown data provider|Unknown dataset/, `${siteId}/${datasetId} has no public loader route`);
  }
  const candidate = global.Gridpull.getInfo("ns_surface_water_candidate", "surface_water");
  assert.equal(candidate.dataset.verified, false, "CA089 remains blocked until response and CORS checks pass");
  assert.ok(!global.Gridpull.listSites().some((entry) => entry.id === "ns_surface_water_candidate"), "the archived candidate is excluded from public providers");
  const archivePage = fs.readFileSync(path.resolve(site, "..", "archive", "withheld-graph-routes-20261122", "DataNovaScotiaSurfaceWater.html"), "utf8");
  assert.match(archivePage, /data-load-dataset type="button" disabled/, "the archived candidate page keeps loading disabled");
  assert.match(archivePage, /data-required-filters="station_number"/, "the candidate graph requires one station series");
  const archiveDir = path.resolve(site, "..", "archive", "withheld-graph-routes-20261122");
  const archiveBase = path.resolve(archiveDir, "../../site");
  assert.equal(archiveBase, site, "the archived page base points at the shared site assets");
  for (const [, asset] of archivePage.matchAll(/(?:src|href)="([^"]+\.(?:js|css)(?:\?[^\"]*)?)"/g)) {
    const localAsset = asset.split("?")[0];
    assert.ok(fs.existsSync(path.resolve(archiveBase, localAsset)), `${localAsset} resolves to an existing shared asset`);
  }
  assert.match(archivePage, /Nova Scotia Open Government Licence/, "the archived page preserves source attribution context");
  assert.doesNotMatch(read("graph.html"), /Nova Scotia|DataNovaScotia/, "the candidate remains unindexed");
  assert.ok(fs.existsSync(path.resolve(site, "..", "archive", "withheld-graph-routes-20261121", "gridpull-before-route-cleanup.js")), "the retired route definitions are preserved outside the upload folder");
  assert.ok(!fs.existsSync(path.resolve(site, "DataNovaScotiaSurfaceWater.html")), "the archived page is outside the upload folder");
});

test("GridGraph exposes only suitable time-series modes and documents safe dimensional encodings", () => {
  const graphComponent = read("GridGraph.6bf43e7.js");
  for (const mode of ["line", "bar", "area", "scatter", "pie", "heatmap"]) assert.ok(graphComponent.includes(`"${mode}"`), `GridGraph supports ${mode} when declared`);
  assert.doesNotMatch(graphComponent, /scatter3d|createTemporal3DTrace|create3DTrace/);
  assert.ok(graphComponent.includes("const TIME_SERIES_TYPES = TYPES"));
  assert.ok(graphComponent.includes('data-pie-additive-period-totals'), "pie requires explicit additive period-total semantics");
  assert.ok(graphComponent.includes('data-comparable-y') && graphComponent.includes('data-stackable-y'), "multi-measure comparisons and stacking require dataset declarations");
  assert.ok(graphComponent.includes("createTemporalHeatmapTrace"), "heatmap maps only observed regular calendar periods");
  assert.ok(graphComponent.includes('setAttribute("aria-label", "Start date")'));
  assert.ok(graphComponent.includes('setAttribute("aria-label", "End date")'));
  assert.ok(graphComponent.includes('this._plot.setAttribute("role", "region")'), "interactive chart contents remain exposed to assistive technology");
  assert.ok(graphComponent.includes('this._plot.setAttribute("aria-label", "Interactive graph")'), "chart region has an accessible name before data loads");
  assert.ok(graphComponent.includes("createTimeSeriesTraces"), "GridGraph supports multiple numeric time-series traces");
  assert.ok(graphComponent.includes("safePlotlyText(columns[index])"), "provider field names are escaped before reaching Plotly");
  assert.ok(graphComponent.includes('this._resize = () => schedulePlotResize(this)'));
  assert.equal(graphComponent.includes("this._resize = () => this.draw()"), false);
});

test("Azure deployment pins checkout immutably and does not persist its token", () => {
  const workflow = fs.readFileSync(path.resolve(site, "..", ".github", "workflows", "azure-static-web-apps.yml"), "utf8");
  assert.match(workflow, /uses: actions\/checkout@[a-f0-9]{40}/, "checkout uses a full commit SHA");
  assert.match(workflow, /persist-credentials: false/, "the deployment job does not retain the checkout token");
  assert.match(workflow, /- name: Run offline regression suite\s+run: node --test tests\/\*\.test\.js/, "the manual upload runs offline tests before deployment");
  assert.ok(workflow.indexOf("Run offline regression suite") < workflow.indexOf("Deploy to Azure Static Web Apps"), "tests gate the deployment step");
});
