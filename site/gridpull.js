/* Tabular data registry and bounded loader. Verify source access before activation. */
(function (root) {
  "use strict";

  const MAX_BYTES = 5_000_000;
  const MAX_ROWS = 20_000;
  const MAX_COLUMNS = 100;
  const MAX_TIME_MS = 20_000;
  const STATCAN_WDS_URL = "https://www150.statcan.gc.ca/t1/wds/rest/getDataFromCubePidCoordAndLatestNPeriods";
  const STATCAN_LICENSE = "https://www.statcan.gc.ca/en/terms-conditions/open-licence";
  function statcanDataset(name, description, productId, coordinate, sourceUrl, table, unit, extra = {}) {
    return {
      name, description, format: "json", schema: "statcan-wds",
      timeSeries: { field: "Reference period", filters: [] }, graphableFields: ["Value"],
      request: { productId, coordinate, latestN: 100 }, sourceUrl, fetchURL: STATCAN_WDS_URL,
      verified: true, table, unit, licenseUrl: STATCAN_LICENSE, ...extra
    };
  }
  const registry = {
    statcan: {
      name: "Statistics Canada",
      url: "https://www.statcan.gc.ca/",
      datasets: {
        windGeneration: statcanDataset("Wind electricity generation", "Monthly Canadian wind power generation by wind power turbine. Values are megawatt-hours (MWh), not installed capacity. The series is national and seasonally unadjusted; Statistics Canada warns that renewable coverage expanded in January 2016, so long-run comparisons should be interpreted with care.", 25100015, "1.1.8.0.0.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2510001501", "25-10-0015-01", "Megawatt-hours (MWh)"),
        hydroGeneration: statcanDataset("Hydroelectric generation", "Monthly Canadian electricity generation from hydraulic turbines. Values are megawatt-hours (MWh), not installed capacity. This series uses total producer classes. The source's coverage expansion for renewable generation began in January 2016; see the table notes before comparing earlier periods.", 25100015, "1.1.2.0.0.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2510001501", "25-10-0015-01", "Megawatt-hours (MWh)"),
        solarGeneration: statcanDataset("Solar electricity generation", "Monthly Canadian solar electricity generation. Values are megawatt-hours (MWh), not installed capacity. This series uses total producer classes. Statistics Canada notes that renewable coverage expanded in January 2016, particularly for solar; see the official table notes before comparing earlier periods.", 25100015, "1.1.9.0.0.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2510001501", "25-10-0015-01", "Megawatt-hours (MWh)"),
        hydroCapacity: statcanDataset("Hydroelectric installed capacity", "Annual installed capacity of Canadian hydraulic-turbine generating plants. Values are kilowatts (kW); capacity is the rated ability to generate electricity, not energy produced. The series covers total producer classes.", 25100022, "1.1.2.0.0.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2510002201", "25-10-0022-01", "Kilowatts (kW)"),
        windCapacity: statcanDataset("Wind installed capacity", "Annual installed capacity of Canadian wind-power generating plants. Values are kilowatts (kW); capacity is the rated ability to generate electricity, not energy produced. The series covers total producer classes.", 25100022, "1.1.3.0.0.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2510002201", "25-10-0022-01", "Kilowatts (kW)"),
        solarCapacity: statcanDataset("Solar installed capacity", "Annual installed capacity of Canadian solar-power generating plants. Values are kilowatts (kW); capacity is the rated ability to generate electricity, not energy produced. The series covers total producer classes.", 25100022, "1.1.5.0.0.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2510002201", "25-10-0022-01", "Kilowatts (kW)"),
        ethanolProduction: statcanDataset("Fuel ethanol production", "Monthly Canadian renewable fuel production for fuel ethanol, measured in cubic metres. This is a fuel-output series, not electricity generation or a lifecycle emissions estimate. The source table reports supply and disposition of renewable fuel products.", 25100082, "1.4.6.0.0.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2510008201", "25-10-0082-01", "Cubic metres (m³)"),
        otherRenewableFuelProduction: statcanDataset("Renewable fuels except fuel ethanol", "Monthly Canadian production of renewable fuels other than fuel ethanol, measured in cubic metres. The source category is reported separately from ethanol; it is not an emissions or lifecycle-carbon measure.", 25100082, "1.4.7.0.0.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2510008201", "25-10-0082-01", "Cubic metres (m³)"),
        bevRegistrations: statcanDataset("Battery-electric vehicle registrations", "Quarterly Canadian new registrations of battery-electric vehicles, measured in vehicles. This is a clean-energy transport adoption indicator; it does not measure electricity use, emissions, or the operating fleet. The latest sample is subject to the source's registration-table definitions and revisions.", 20100025, "1.2.1.1.0.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2010002501", "20-10-0025-01", "Vehicles"),
        solarResearch: statcanDataset("Solar-energy business R&D spending", "Annual in-house research and development spending by Canadian businesses for solar energy technologies. Statistics Canada reports values in millions of dollars; the loader applies the source scalar to display dollars. This is business R&D, not public-sector spending, installed capacity, or electricity generation. Blank source observations remain gaps, and source quality flags are listed after loading.", 27100347, "1.1.1.10.1.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2710034701", "27-10-0347-01", "Dollars (source scale: millions)", { sourceQualityNote: "The annual business R&D series has source quality flags; each period's flag is identified above the chart. Blank observations stay blank because the source response provides no reason for the missing value." }),
        windResearch: statcanDataset("Wind-energy business R&D spending", "Annual Canadian business in-house R&D expenditures for the source category wind energy. Values are millions of dollars scaled to dollars. This is spending, not installed wind capacity, electricity output, or emissions avoided. Blank source observations remain gaps; source quality flags appear above the chart.", 27100347, "1.1.1.14.1.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2710034701", "27-10-0347-01", "Canadian dollars (source scale: millions)", { sourceQualityNote: "The observed Statistics Canada quality grades for this series are A (excellent), C (good), and D (acceptable). Blank source observations remain gaps with no inferred reason. R&D is business spending, not deployment or emissions savings." }),
        bioEnergyResearch: statcanDataset("Bio-energy business R&D spending", "Annual Canadian business in-house R&D expenditures for the source category bio-energy. Values are millions of dollars scaled to dollars. A bio-energy category does not establish feedstock, renewable origin, or lifecycle emissions. Blank source observations remain gaps; source quality flags appear above the chart.", 27100347, "1.1.1.15.1.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2710034701", "27-10-0347-01", "Canadian dollars (source scale: millions)", { sourceQualityNote: "Statistics Canada quality grades are shown by period; observed grades include B, C, D, and E (use with caution). Blank observations stay blank because the source response provides no reason for the missing value. This is R&D expenditure, not output or avoided emissions." }),
        smallHydroResearch: statcanDataset("Small-hydro business R&D spending", "Annual Canadian business in-house R&D expenditures for the source category small hydro (less than or equal to 10 MW). Values are millions of dollars scaled to dollars. This measures spending, not installed capacity or generation. The source's small- and large-hydro bounds both include exactly 10 MW; the categories are not mutually exclusive at that boundary. Blank values remain gaps.", 27100347, "1.1.1.21.1.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2710034701", "27-10-0347-01", "Canadian dollars (source scale: millions)", { sourceQualityNote: "Statistics Canada quality grades are shown by period; observed grades include B, C, D, and E. Blank source observations remain gaps with no inferred reason. The <=10 MW category shares the 10 MW boundary with the source's >=10 MW category." }),
        largeHydroResearch: statcanDataset("Large-hydro business R&D spending", "Annual Canadian business in-house R&D expenditures for the source category large hydro (greater than or equal to 10 MW). Values are millions of dollars scaled to dollars. This measures spending, not installed capacity or generation. The source's small- and large-hydro bounds both include exactly 10 MW; the categories are not mutually exclusive at that boundary. Blank values remain gaps.", 27100347, "1.1.1.22.1.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2710034701", "27-10-0347-01", "Canadian dollars (source scale: millions)", { sourceQualityNote: "Statistics Canada quality grades are shown by period; observed grades include B, C, D, and E. Blank source observations remain gaps with no inferred reason. The >=10 MW category shares the 10 MW boundary with the source's <=10 MW category." }),
        otherRenewableResearch: statcanDataset("Other-renewable business R&D spending", "Annual Canadian business in-house R&D expenditures for the source category other renewable energy. Values are millions of dollars scaled to dollars. This is an R&D category, not a measure of technology deployment, energy output, or emissions avoided. Blank source observations remain gaps.", 27100347, "1.1.1.23.1.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2710034701", "27-10-0347-01", "Canadian dollars (source scale: millions)", { sourceQualityNote: "Statistics Canada quality grades are shown by period; observed grades include A, B, C, and E (use with caution). Blank source observations remain gaps with no inferred reason." }),
        transmissionResearch: statcanDataset("Electricity transmission, distribution and storage R&D spending", "Annual Canadian business in-house R&D expenditures for the source category electricity transmission, distribution and storage. Values are millions of dollars scaled to dollars. This measures research spending across the named infrastructure category, not energy generation or emissions avoided.", 27100347, "1.1.1.32.1.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2710034701", "27-10-0347-01", "Canadian dollars (source scale: millions)", { sourceQualityNote: "Statistics Canada quality grades are shown by period; observed grades include A, B, C, and E (use with caution). R&D expenditure is not infrastructure capacity or electricity output." }),
        hydrogenFuelCellsResearch: statcanDataset("Hydrogen and fuel-cell business R&D spending", "Annual Canadian business in-house R&D expenditures for the source aggregate hydrogen and fuel cells. Values are millions of dollars scaled to dollars. The aggregate does not identify hydrogen production pathways or lifecycle emissions and does not establish that hydrogen is renewable or low-carbon. This is spending, not output.", 27100347, "1.1.1.33.1.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2710034701", "27-10-0347-01", "Canadian dollars (source scale: millions)", { sourceQualityNote: "Statistics Canada quality grades are shown by period; observed grades include C, D, and E (use with caution). The combined source category does not identify a hydrogen pathway or lifecycle emissions." }),
        energyEfficiencyResearch: statcanDataset("Energy-efficiency business R&D spending", "Annual Canadian business in-house R&D expenditures for the source aggregate energy efficiency. Values are millions of dollars scaled to dollars. This is spending, not measured energy savings, deployment, or emissions avoided.", 27100347, "1.1.1.42.1.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2710034701", "27-10-0347-01", "Canadian dollars (source scale: millions)", { sourceQualityNote: "Statistics Canada quality grades are shown by period; observed grades include A, B, and C. R&D expenditure does not measure energy savings or emissions avoided." }),
        phevRegistrations: statcanDataset("Plug-in hybrid electric vehicle registrations", "Quarterly Canadian new registrations of plug-in hybrid electric vehicles, measured in vehicles. PHEVs combine rechargeable battery and internal-combustion power. This clean-transport indicator is a registration flow, not the vehicle stock, electricity use, or an emissions estimate.", 20100025, "1.3.1.1.0.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2010002501", "20-10-0025-01", "Vehicles", { sourceQualityNote: "This series reports newly registered vehicles each quarter, not the number of PHEVs in service. Geographic totals follow the table's reporting coverage." }),
        biomassGeneration: statcanDataset("Biomass electricity generation", "Monthly Canadian electricity generation from the source category biomass, measured in megawatt-hours (MWh). Biomass is a source classification; this series does not establish feedstock, renewable origin, or lifecycle emissions. It measures generation, not installed capacity.", 25100015, "1.1.13.0.0.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2510001501", "25-10-0015-01", "Megawatt-hours (MWh)", { sourceQualityNote: "Statistics Canada quality grades and symbols are shown by period. Blank observations remain gaps; the source response does not explain all blanks." }),
        nuclearGeneration: statcanDataset("Nuclear electricity generation", "Monthly Canadian electricity generation from nuclear steam turbines, measured in megawatt-hours (MWh). This is nuclear generation, not renewable generation. The source identifies the generation technology; this series does not measure lifecycle emissions or installed capacity.", 25100015, "1.1.4.0.0.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2510001501", "25-10-0015-01", "Megawatt-hours (MWh)"),
        nuclearCapacity: statcanDataset("Nuclear installed capacity", "Annual installed capacity of Canadian nuclear steam-turbine generating plants, measured in kilowatts (kW). Capacity is rated power, not energy produced. The source category is nuclear, not renewable.", 25100022, "1.1.8.0.0.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=2510002201", "25-10-0022-01", "Kilowatts (kW)"),
        nuclearCapitalExpenditure: statcanDataset("Nuclear power-plant capital expenditure", "Annual Canadian capital expenditure reported for the source category nuclear power plants across all industries. Values are millions of dollars scaled to dollars. This is capital spending, not installed capacity, construction completions, electricity generation, or emissions reductions.", 34100063, "1.1.63.0.0.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3410006301", "34-10-0063-01", "Canadian dollars (source scale: millions)", { sourceQualityNote: "Source unit is dollars in millions; each plotted value applies the source million-dollar scalar. The industry coverage is the table's all-industries total, not a utility-only estimate." }),
        hydroCapitalExpenditure: statcanDataset("Hydro-electric power-plant capital expenditure", "Annual Canadian capital expenditure reported for the source category hydro-electric power plants across all industries. Values are millions of dollars scaled to dollars. This is capital spending, not installed capacity, construction completions, electricity generation, or emissions reductions.", 34100063, "1.1.64.0.0.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3410006301", "34-10-0063-01", "Canadian dollars (source scale: millions)", { sourceQualityNote: "Source unit is dollars in millions; each plotted value applies the source million-dollar scalar. The industry coverage is the table's all-industries total, not a utility-only estimate." }),
        nuclearElectricityOutput: statcanDataset("Nuclear electricity economic output", "Annual output in Canada's Environmental and Clean Technology Products Economic Account for electricity from nuclear sources. Values are millions of current Canadian dollars scaled to dollars, not MWh or GDP. The source classifies nuclear electricity in this clean-technology account; this is an economic output measure and not a lifecycle-emissions estimate.", 36100627, "1.1.5.0.0.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3610062701", "36-10-0627-01", "Current Canadian dollars (source scale: millions)", { sourceQualityNote: "Statistics Canada marks preliminary estimates with a p symbol; those period-specific symbols appear above the chart. Output is a nominal-dollar economic measure, not electricity generation in MWh." }),
        renewableElectricityOutput: statcanDataset("Renewable-source electricity economic output", "Annual output in Canada's Environmental and Clean Technology Products Economic Account for electricity from renewable sources. Values are millions of current Canadian dollars scaled to dollars, not MWh or GDP. The source measure is economic output; it does not show lifecycle emissions or energy generation volume.", 36100627, "1.1.6.0.0.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3610062701", "36-10-0627-01", "Current Canadian dollars (source scale: millions)", { sourceQualityNote: "Statistics Canada marks preliminary estimates with a p symbol; those period-specific symbols appear above the chart. Output is a nominal-dollar economic measure, not electricity generation in MWh." }),
        nuclearElectricityRealGDP: statcanDataset("Nuclear electricity real GDP", "Annual real gross domestic product at basic prices in the Environmental and Clean Technology Products Economic Account for electricity from nuclear sources. Values are millions of 2017 constant Canadian dollars scaled to dollars. This real-GDP measure is separate from current-dollar output, capital spending, and MWh generation.", 36100630, "1.3.5.0.0.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3610063001", "36-10-0630-01", "2017 constant Canadian dollars (source scale: millions)", { sourceQualityNote: "Statistics Canada marks preliminary estimates with a p symbol; those period-specific symbols appear above the chart. This real-GDP measure uses 2017 constant dollars and is not current-dollar output." }),
        renewableElectricityRealGDP: statcanDataset("Renewable-source electricity real GDP", "Annual real gross domestic product at basic prices in the Environmental and Clean Technology Products Economic Account for electricity from renewable sources. Values are millions of 2017 constant Canadian dollars scaled to dollars. This real-GDP measure is separate from current-dollar output, capital spending, and MWh generation.", 36100630, "1.3.6.0.0.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3610063001", "36-10-0630-01", "2017 constant Canadian dollars (source scale: millions)", { sourceQualityNote: "Statistics Canada marks preliminary estimates with a p symbol; those period-specific symbols appear above the chart. This real-GDP measure uses 2017 constant dollars and is not current-dollar output." }),
        cleanElectricityImports: statcanDataset("Clean-electricity imports", "Annual Canadian international imports in the Environmental and Clean Technology Products Economic Account for the source category clean electricity. Values are millions of current Canadian dollars scaled to dollars, not MWh. The source says this category includes electricity from clean-energy sources such as solar, hydro, and nuclear; it is an economic trade value, not a generation measure.", 36100646, "1.1.1.4.0.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3610064601", "36-10-0646-01", "Current Canadian dollars (source scale: millions)", { sourceQualityNote: "Statistics Canada marks preliminary estimates with a p symbol; those period-specific symbols appear above the chart. The clean-electricity product group includes multiple source technologies and is not a physical energy-volume series." }),
        cleanElectricityExports: statcanDataset("Clean-electricity exports", "Annual Canadian international exports in the Environmental and Clean Technology Products Economic Account for the source category clean electricity. Values are millions of current Canadian dollars scaled to dollars, not MWh. The source says this category includes electricity from clean-energy sources such as solar, hydro, and nuclear; it is an economic trade value, not a generation measure.", 36100646, "1.2.1.4.0.0.0.0.0.0", "https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=3610064601", "36-10-0646-01", "Current Canadian dollars (source scale: millions)", { sourceQualityNote: "Statistics Canada marks preliminary estimates with a p symbol; those period-specific symbols appear above the chart. The clean-electricity product group includes multiple source technologies and is not a physical energy-volume series." })
      }
    },
    // Candidate implementation kept out of the public directory until the
    // bounded response and graph-origin CORS checks are completed.
    ns_surface_water_candidate: {
      name: "Nova Scotia Open Data (candidate)",
      url: "https://data.novascotia.ca/",
      hidden: true,
      datasets: {
        surface_water: {
          name: "Surface Water Quality Monitoring Network",
          description: "Archived candidate implementation for hourly surface-water measurements. Select a station after source access is verified; the public catalogue identifies date, time, station, temperature, pH, specific conductance, turbidity, and dissolved oxygen fields. Units, representative station continuity, response behavior, and browser access remain under review.",
          format: "json",
          schema: "socrata-surface-water",
          timeSeries: { field: "Observation period", requestField: "date", filters: ["station_number"] },
          graphableFields: ["temperature_c", "ph", "specific_conductance_s_cm", "dissolved_oxygen_mg_l"],
          request: { resourceId: "bkfi-mjgw", limit: 100, fields: ["date", "time", "station_number", "temperature_c", "ph", "specific_conductance_s_cm", "dissolved_oxygen_mg_l"], orderBy: ["date", "time"] },
          sourceUrl: "https://data.novascotia.ca/Nature-and-Environment/Surface-Water-Quality-Monitoring-Network-Continuou/bkfi-mjgw",
          fetchURL: "https://data.novascotia.ca/resource/bkfi-mjgw.json",
          verified: false,
          disabledReason: "Archived candidate. Browser response and CORS checks are still required before loading is enabled."
        }
      }
    }
  };

  function isTimeSeriesDataset(dataset) {
    return Boolean(dataset?.timeSeries && typeof dataset.timeSeries.field === "string" && Array.isArray(dataset.timeSeries.filters) && Array.isArray(dataset.graphableFields) && dataset.graphableFields.length > 0);
  }
  function listSites() {
    return Object.keys(registry).filter((id) => !registry[id].hidden && Object.values(registry[id].datasets).some(isTimeSeriesDataset)).map((id) => ({ id, name: registry[id].name, url: registry[id].url }));
  }
  function listDatasets(siteId) {
    const site = registry[siteId];
    if (!site) throw new Error("Unknown data provider.");
    return Object.keys(site.datasets).map((id) => ({ id, ...site.datasets[id] })).filter(isTimeSeriesDataset);
  }
  function getInfo(siteId, datasetId) {
    const site = registry[siteId];
    if (!site) throw new Error("Unknown data provider.");
    const dataset = site && site.datasets[datasetId];
    if (!dataset) throw new Error("Unknown dataset.");
    return { site: { id: siteId, name: site.name, url: site.url }, dataset: { id: datasetId, ...dataset } };
  }
  function parseCSV(text) {
    text = String(text).replace(/^\uFEFF/, "");
    const rows = [];
    let row = [], cell = "", quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') quoted = false;
        else cell += c;
      } else if (c === '"') quoted = true;
      else if (c === ",") { row.push(cell); cell = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); cell = "";
        if (row.some((v) => v !== "")) rows.push(row);
        row = [];
        if (rows.length > MAX_ROWS + 1) throw new Error("Dataset exceeds the row limit.");
      } else cell += c;
    }
    if (quoted) throw new Error("CSV contains an unfinished quoted field.");
    row.push(cell); if (row.some((v) => v !== "")) rows.push(row);
    if (!rows.length) return { columns: [], rows: [] };
    const columns = rows.shift().slice(0, MAX_COLUMNS).map((v, i) => (v.trim() || `Column ${i + 1}`).slice(0, 160));
    if (rows.length > MAX_ROWS) throw new Error("Dataset exceeds the row limit.");
    return { columns, rows: rows.map((r) => columns.map((_, i) => String(r[i] ?? "").slice(0, 20_000))) };
  }
  function normalizeJSON(json) {
    function findRows(value, depth = 0) {
      if (Array.isArray(value)) return value;
      if (!value || typeof value !== "object" || depth >= 5) return null;
      for (const key of ["records", "data", "result", "observations", "value", "vectorDataPoint", "object"]) {
        if (Array.isArray(value[key])) return value[key];
      }
      for (const key of ["result", "data", "object", "value"]) {
        const rows = findRows(value[key], depth + 1);
        if (rows) return rows;
      }
      return null;
    }
    let values = findRows(json);
    if (!values && json && typeof json === "object") values = Object.values(json);
    if (values && !Array.isArray(values) && typeof values === "object") values = Object.values(values);
    if (!Array.isArray(values)) throw new Error("The response does not contain a tabular array.");
    if (values.length > MAX_ROWS) throw new Error("Dataset exceeds the row limit.");
    if (!values.length) return { columns: [], rows: [] };
    if (Array.isArray(values[0])) {
      const width = Math.min(MAX_COLUMNS, values.reduce((max, row) => Math.max(max, Array.isArray(row) ? row.length : 0), 0));
      const columns = Array.from({ length: width }, (_, i) => `Column ${i + 1}`);
      return { columns, rows: values.map((r) => columns.map((_, i) => Array.isArray(r) && r[i] != null ? String(r[i]).slice(0, 20_000) : "")) };
    }
    if (!values[0] || typeof values[0] !== "object") throw new Error("The response rows are not records.");
    const columns = [...new Set(values.flatMap((r) => Object.keys(r || {})))].slice(0, MAX_COLUMNS);
    return { columns, rows: values.map((r) => columns.map((key) => r && r[key] != null ? String(r[key]).slice(0, 20_000) : "")) };
  }
  function scaleStatCanDecimal(value, factor) {
    const source = String(value).trim();
    if (source.length > 20_000) throw new Error("Statistics Canada numeric value exceeds the cell length limit.");
    const match = /^([+-]?)(\d+)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(source);
    if (!match) throw new Error("Statistics Canada returned an invalid numeric value.");
    const sign = match[1] === "-" ? "-" : "";
    const integer = match[2];
    const fraction = match[3] || "";
    const digits = integer + fraction;
    const exponent = Number(match[4] || 0);
    if (!Number.isSafeInteger(exponent)) throw new Error("Statistics Canada numeric exponent is outside the supported range.");
    const point = integer.length + exponent + factor;
    if (!Number.isSafeInteger(point)) throw new Error("Statistics Canada numeric exponent is outside the supported range.");
    const outputLength = sign.length + (point <= 0 ? 2 - point + digits.length : point >= digits.length ? point : digits.length + 1);
    if (!Number.isSafeInteger(outputLength) || outputLength > 20_000) throw new Error("Statistics Canada numeric value exceeds the cell length limit.");
    let scaled;
    if (point <= 0) scaled = `0.${"0".repeat(-point)}${digits}`;
    else if (point >= digits.length) scaled = digits + "0".repeat(point - digits.length);
    else scaled = `${digits.slice(0, point)}.${digits.slice(point)}`;
    const [whole, decimal] = scaled.split(".");
    const normalizedWhole = whole.replace(/^0+(?=\d)/, "");
    return `${sign}${normalizedWhole}${decimal === undefined ? "" : `.${decimal}`}`;
  }
  function normalizeStatCanWDS(json, productId, expectedCoordinate = "") {
    if (!Array.isArray(json) || json.length !== 1 || json[0]?.status !== "SUCCESS") throw new Error("Statistics Canada returned an unsuccessful data response.");
    const result = json[0].object;
    if (!result || Number(result.productId) !== productId || (expectedCoordinate && result.coordinate !== expectedCoordinate) || !Array.isArray(result.vectorDataPoint)) throw new Error("Statistics Canada returned an unexpected data series.");
    if (result.vectorDataPoint.length > MAX_ROWS) throw new Error("Dataset exceeds the row limit.");
    const qualityLabels = { 0: "normal", 1: "not available", 2: "rounded to zero", 3: "quality A (excellent)", 4: "quality B (very good)", 5: "quality C (good)", 6: "quality D (acceptable)", 7: "quality E (use with caution)", 8: "quality F (unreliable)", 9: "not applicable", 10: "below detection limit" };
    const symbolLabels = { 0: "none", 1: "preliminary", 3: "revised" };
    const points = result.vectorDataPoint.map((point) => {
      const period = point.refPer || point.refPerRaw || "";
      let value = "";
      if (point.value !== null && point.value !== undefined && point.value !== "") {
        const numeric = Number(point.value);
        const factor = Number(point.scalarFactorCode ?? 0);
        if (!Number.isFinite(numeric) || !Number.isInteger(factor) || factor < 0 || factor > 6) throw new Error("Statistics Canada returned an invalid numeric value.");
        value = scaleStatCanDecimal(point.value, factor);
      }
      const status = point.statusCode === null || point.statusCode === undefined ? null : Number(point.statusCode);
      const symbol = point.symbolCode === null || point.symbolCode === undefined ? null : Number(point.symbolCode);
      if ((status !== null && !Object.hasOwn(qualityLabels, status)) || (symbol !== null && !Object.hasOwn(symbolLabels, symbol))) throw new Error("Statistics Canada returned an unknown quality or symbol code.");
      return { period: String(period).slice(0, 80), row: [String(period).slice(0, 80), value], status, symbol };
    }).sort((left, right) => left.period.localeCompare(right.period, undefined, { numeric: true }));
    const quality = points.flatMap(({ period, row, status, symbol }) => {
      const labels = [];
      if (status !== null && status !== 0) labels.push(qualityLabels[status]);
      if (symbol !== null && symbol !== 0) labels.push(symbolLabels[symbol]);
      if (row[1] === "" && !labels.length) labels.push("no numeric value provided by the source");
      return labels.length ? [{ period, labels }] : [];
    });
    return { columns: ["Reference period", "Value"], rows: points.map((point) => point.row), quality };
  }
  function normalizeCKANDatastore(json, request) {
    if (!json || json.success !== true || !json.result || json.result.resource_id !== request.resourceId || !Array.isArray(json.result.records)) {
      throw new Error("Données Québec returned an unexpected DataStore response.");
    }
    if (!Number.isInteger(request.limit) || request.limit < 1 || request.limit > MAX_ROWS || json.result.records.length > request.limit) {
      throw new Error("Données Québec returned more rows than requested.");
    }
    const fields = request.fields;
    if (!Array.isArray(fields) || !fields.length || fields.length > MAX_COLUMNS || fields.some((field) => typeof field !== "string" || !/^[A-Za-z0-9_]+$/.test(field))) {
      throw new Error("The configured DataStore fields are invalid.");
    }
    return { columns: fields, rows: json.result.records.map((record) => fields.map((field) => record && record[field] != null ? String(record[field]).slice(0, 20_000) : "")) };
  }
  function normalizeSocrata(json, request) {
    if (!Array.isArray(json)) throw new Error("Socrata returned an unexpected SODA response.");
    if (!request || !Array.isArray(request.fields) || !request.fields.length || request.fields.length > MAX_COLUMNS || request.fields.some((field) => typeof field !== "string" || !/^[A-Za-z0-9_]+$/.test(field))) {
      throw new Error("The configured Socrata fields are invalid.");
    }
    if (!Number.isInteger(request.limit) || request.limit < 1 || request.limit > MAX_ROWS || json.length > request.limit) throw new Error("Socrata returned more rows than requested.");
    return { columns: [...request.fields], rows: json.map((record) => {
      if (!record || typeof record !== "object" || Array.isArray(record)) throw new Error("Socrata returned a non-record row.");
      return request.fields.map((field) => record[field] == null ? "" : String(record[field]).slice(0, 20_000));
    }) };
  }
  function surfaceWaterPeriod(date, time) {
    const dateText = String(date ?? "").trim();
    const dateMatch = dateText.match(/^(\d{4}-\d{2}-\d{2})(?:T.*)?$/);
    if (!dateMatch || !isValidTimePeriod(dateMatch[1])) throw new Error("Nova Scotia returned an invalid observation date.");
    const timeText = String(time ?? "").trim();
    let hour, minute, second;
    const clock24 = timeText.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    const clock12 = timeText.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)$/i);
    if (clock24) {
      hour = Number(clock24[1]); minute = Number(clock24[2]); second = Number(clock24[3] || 0);
      if (hour > 23) throw new Error("Nova Scotia returned an invalid observation time.");
    } else if (clock12) {
      hour = Number(clock12[1]); minute = Number(clock12[2]); second = Number(clock12[3] || 0);
      if (hour < 1 || hour > 12) throw new Error("Nova Scotia returned an invalid observation time.");
      hour = (hour % 12) + (/PM/i.test(clock12[4]) ? 12 : 0);
    } else throw new Error("Nova Scotia returned an unsupported observation time format.");
    if (minute > 59 || second > 59) throw new Error("Nova Scotia returned an invalid observation time.");
    return `${dateMatch[1]}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:${String(second).padStart(2, "0")}`;
  }
  function normalizeSocrataSurfaceWater(json, request) {
    const expected = ["date", "time", "station_number", "temperature_c", "ph", "specific_conductance_s_cm", "dissolved_oxygen_mg_l"];
    if (!Array.isArray(json) || !request || request.resourceId !== "bkfi-mjgw" || request.limit !== 100 || JSON.stringify(request.fields) !== JSON.stringify(expected) || json.length > 100) {
      throw new Error("Nova Scotia returned an unexpected bounded surface-water response.");
    }
    const columns = ["Observation period", "station_number", ...expected.slice(3)];
    const rows = json.map((record) => {
      if (!record || typeof record !== "object" || Array.isArray(record)) throw new Error("Nova Scotia returned a non-record row.");
      const period = surfaceWaterPeriod(record.date, record.time);
      const station = String(record.station_number ?? "").trim();
      if (!station) throw new Error("Nova Scotia returned a row without a station identifier.");
      const measures = expected.slice(3).map((field) => {
        const raw = record[field];
        if (raw === null || raw === undefined || String(raw).trim() === "") return "";
        const value = Number(raw);
        if (!Number.isFinite(value)) throw new Error("Nova Scotia returned a non-numeric measurement.");
        return String(value);
      });
      return [period, station, ...measures];
    });
    return { columns, rows };
  }
  function isGraphableTable(table, graphableFields) {
    if (!table || !Array.isArray(table.columns) || !Array.isArray(table.rows) || !Array.isArray(graphableFields)) return false;
    return graphableFields.some((name) => {
      const index = table.columns.indexOf(name);
      if (index < 0) return false;
      for (const row of table.rows) {
        const raw = row[index];
        const value = typeof raw === "number" ? raw : (typeof raw === "string" && raw.trim() ? Number(raw.replace(/[,$%\s]/g, "")) : NaN);
        if (Number.isFinite(value)) return true;
      }
      return false;
    });
  }
  function isValidTimePeriod(value) {
    const text = String(value ?? "").trim();
    if (/^\d{4}$/.test(text)) return true;
    const timestamp = text.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|[+-]\d{2}:\d{2})?$/i);
    if (timestamp) {
      const year = Number(timestamp[1]), month = Number(timestamp[2]), day = Number(timestamp[3]);
      const hour = Number(timestamp[4]), minute = Number(timestamp[5]), second = Number(timestamp[6] || 0);
      if (month < 1 || month > 12 || day < 1 || (timestamp[7] || "").length > 3 || hour > 23 || minute > 59 || second > 59) return false;
      const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
      const daysInMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
      if (day > daysInMonth[month - 1]) return false;
      const offset = (timestamp[8] || "").match(/^([+-])(\d{2}):(\d{2})$/);
      if (offset && (Number(offset[2]) > 14 || Number(offset[3]) > 59 || (Number(offset[2]) === 14 && Number(offset[3]) !== 0))) return false;
      return true;
    }
    const match = text.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?$/);
    if (!match) return false;
    const year = Number(match[1]), month = Number(match[2]), day = Number(match[3] || 1);
    if (month < 1 || month > 12 || day < 1 || day > 31) return false;
    const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    const daysInMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    return day <= daysInMonth[month - 1];
  }
  function isTimeSeriesTable(table, timeField, graphableFields, filterFields = []) {
    if (!table || !Array.isArray(table.columns) || !Array.isArray(table.rows) || !Array.isArray(graphableFields) || !graphableFields.length || !Array.isArray(filterFields)) return false;
    const allowed = new Set([timeField, ...filterFields, ...graphableFields]);
    if (!timeField || table.columns.indexOf(timeField) < 0 || table.columns.length !== allowed.size || table.columns.some((column) => !allowed.has(column))) return false;
    const timeIndex = table.columns.indexOf(timeField);
    const measureIndexes = graphableFields.map((field) => table.columns.indexOf(field));
    if (measureIndexes.some((index) => index < 0)) return false;
    if (!table.rows.length || table.rows.some((row) => !Array.isArray(row) || row.length !== table.columns.length || !isValidTimePeriod(row[timeIndex]))) return false;
    return measureIndexes.every((index) => table.rows.some((row) => {
      const raw = row[index];
      if (raw === null || raw === undefined || String(raw).trim() === "") return false;
      const value = typeof raw === "number" ? raw : Number(String(raw).replace(/[,$%\s]/g, ""));
      return Number.isFinite(value);
    }) && table.rows.every((row) => {
      const raw = row[index];
      return raw === null || raw === undefined || String(raw).trim() === "" || Number.isFinite(typeof raw === "number" ? raw : Number(String(raw).replace(/[,$%\s]/g, "")));
    }));
  }
  function requestOptionsFor(dataset, signal) {
    const requestOptions = {
      mode: "cors", credentials: "omit", signal,
      headers: { Accept: dataset.format === "json" ? "application/json" : "text/csv, application/json" }
    };
    if (dataset.schema === "statcan-wds") {
      requestOptions.method = "POST";
      requestOptions.headers = { Accept: "application/json", "Content-Type": "application/json" };
      requestOptions.body = JSON.stringify([dataset.request]);
    } else if (dataset.schema === "socrata-soda2") {
      requestOptions.method = "GET";
    }
    return requestOptions;
  }
  function buildSocrataURL(endpoint, dataset) {
    const request = dataset?.request;
    const timeField = dataset?.timeSeries?.requestField || dataset?.timeSeries?.field;
    const fieldPattern = /^[A-Za-z_][A-Za-z0-9_]*$/;
    if (!request || !/^[a-z0-9]{4}-[a-z0-9]{4}$/.test(request.resourceId) || !Number.isInteger(request.limit) || request.limit < 1 || request.limit > MAX_ROWS) {
      throw new Error("The configured Socrata resource or row limit is invalid.");
    }
    if (!fieldPattern.test(timeField || "") || !Array.isArray(request.fields) || !request.fields.length || request.fields.length > MAX_COLUMNS || request.fields.some((field) => typeof field !== "string" || !fieldPattern.test(field)) || new Set(request.fields).size !== request.fields.length || !request.fields.includes(timeField)) {
      throw new Error("The configured Socrata fields or time axis are invalid.");
    }
    if (!Array.isArray(dataset.graphableFields) || !dataset.graphableFields.length || dataset.graphableFields.some((field) => !fieldPattern.test(field) || !request.fields.includes(field))) {
      throw new Error("The configured Socrata measures are invalid.");
    }
    const url = new URL(endpoint);
    const source = new URL(dataset.sourceUrl);
    if (url.protocol !== "https:" || source.protocol !== "https:" || url.hostname !== source.hostname || url.pathname !== `/resource/${request.resourceId}.json`) {
      throw new Error("The configured Socrata endpoint does not match its official HTTPS source.");
    }
    url.search = "";
    url.searchParams.set("$select", request.fields.join(","));
    const orderBy = request.orderBy || [timeField];
    if (!Array.isArray(orderBy) || !orderBy.length || orderBy.some((field) => typeof field !== "string" || !fieldPattern.test(field) || !request.fields.includes(field))) {
      throw new Error("The configured Socrata sort fields are invalid.");
    }
    url.searchParams.set("$order", orderBy.map((field) => `${field} DESC`).join(","));
    url.searchParams.set("$limit", String(request.limit));
    return url;
  }
  async function readBounded(response) {
    if (!response.body || typeof response.body.getReader !== "function") throw new Error("This browser cannot safely stream the dataset response.");
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let total = 0, text = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BYTES) { await reader.cancel(); throw new Error("Dataset exceeds the 5 MB limit."); }
      text += decoder.decode(value, { stream: true });
    }
    return text + decoder.decode();
  }
  async function load(siteId, datasetId, options = {}) {
    const info = getInfo(siteId, datasetId);
    if (!info.dataset.verified || !info.dataset.fetchURL) throw new Error("The dataset's direct public endpoint has not been verified yet.");
    if (!isTimeSeriesDataset(info.dataset)) throw new Error("This dataset is disabled. Only reviewed time-series datasets can be graphed.");
    if (!Array.isArray(info.dataset.graphableFields) || !info.dataset.graphableFields.length) throw new Error("This dataset contains labels or reference fields but no approved numeric measure for graphing.");
    const url = info.dataset.schema === "socrata-soda2" ? buildSocrataURL(info.dataset.fetchURL, info.dataset) : new URL(info.dataset.fetchURL);
    if (url.protocol !== "https:") throw new Error("Only HTTPS data sources are supported.");
    if (info.dataset.schema === "ckan-datastore") {
      const request = info.dataset.request;
      url.searchParams.set("resource_id", request.resourceId);
      url.searchParams.set("limit", String(request.limit));
      url.searchParams.set("fields", request.fields.join(","));
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(new Error("Dataset request timed out.")), MAX_TIME_MS);
    const cancel = () => controller.abort(options.signal.reason);
    if (options.signal) {
      if (options.signal.aborted) cancel();
      else options.signal.addEventListener("abort", cancel, { once: true });
    }
    try {
      const requestOptions = requestOptionsFor(info.dataset, controller.signal);
      const response = await (options.fetch || fetch)(url.href, requestOptions);
      if (!response.ok) throw new Error(`Data source returned HTTP ${response.status}.`);
      const contentType = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
      const isJSON = contentType === "application/json" || contentType === "text/json" || /^application\/[a-z0-9.+-]+\+json$/.test(contentType);
      const isCSV = contentType === "text/csv" || contentType === "application/csv";
      if (info.dataset.format === "json" && !isJSON) throw new Error("The data source returned an unexpected content type.");
      if (info.dataset.format === "csv" && !isCSV) throw new Error("The data source returned an unexpected content type.");
      const declared = Number(response.headers.get("content-length"));
      if (declared > MAX_BYTES) throw new Error("Dataset exceeds the 5 MB limit.");
      const text = await readBounded(response);
      const json = info.dataset.format === "json" ? JSON.parse(text) : null;
      let table = info.dataset.format === "csv" ? parseCSV(text) : info.dataset.schema === "statcan-wds" ? normalizeStatCanWDS(json, info.dataset.request.productId, info.dataset.request.coordinate) : info.dataset.schema === "ckan-datastore" ? normalizeCKANDatastore(json, info.dataset.request) : info.dataset.schema === "socrata-soda2" ? normalizeSocrata(json, info.dataset.request) : info.dataset.schema === "socrata-surface-water" ? normalizeSocrataSurfaceWater(json, info.dataset.request) : normalizeJSON(json);
      if (info.dataset.unitSourceURL) {
        const unitResponse = await (options.fetch || fetch)(info.dataset.unitSourceURL, { mode: "cors", credentials: "omit", signal: controller.signal, headers: { Accept: "application/json" } });
        if (!unitResponse.ok) throw new Error(`Health Canada unit definitions returned HTTP ${unitResponse.status}.`);
        const unitContentType = (unitResponse.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
        if (unitContentType !== "application/json" && unitContentType !== "text/json") throw new Error("Health Canada returned an unexpected nutrient-unit format.");
        const unitText = await readBounded(unitResponse);
        const unitTable = normalizeJSON(JSON.parse(unitText));
        const idIndex = unitTable.columns.indexOf("nutrient_name_id"), unitIndex = unitTable.columns.indexOf("unit");
        const amountIdIndex = table.columns.indexOf("nutrient_name_id");
        if (idIndex < 0 || unitIndex < 0 || amountIdIndex < 0) throw new Error("Health Canada's nutrient-unit fields did not match the reviewed CNF schema.");
        const unitMap = new Map(unitTable.rows.map((row) => [String(row[idIndex]), String(row[unitIndex] || "")]));
        if (table.rows.some((row) => !unitMap.get(String(row[amountIdIndex] ?? "")))) throw new Error("Health Canada did not provide a unit for every nutrient measurement.");
        table = { columns: [...table.columns, info.dataset.unitField], rows: table.rows.map((row) => [...row, unitMap.get(String(row[amountIdIndex]))]) };
      }
      if (!isTimeSeriesTable(table, info.dataset.timeSeries.field, info.dataset.graphableFields, info.dataset.timeSeries.filters)) throw new Error("The source did not return the reviewed time axis and numeric graph measures. This dataset was not displayed.");
      return { ...table, source: info.site, dataset: info.dataset };
    } catch (error) {
      if (controller.signal.aborted && controller.signal.reason instanceof Error) throw controller.signal.reason;
      if (error instanceof SyntaxError) throw new Error("The data source returned invalid JSON.");
      throw error;
    } finally {
      clearTimeout(timeout);
      options.signal?.removeEventListener("abort", cancel);
    }
  }
  root.Gridpull = Object.freeze({ listSites, listDatasets, getInfo, load, parseCSV, normalizeJSON, normalizeStatCanWDS, normalizeCKANDatastore, normalizeSocrata, normalizeSocrataSurfaceWater, isGraphableTable, isTimeSeriesTable, requestOptionsFor, buildSocrataURL });
})(typeof window === "undefined" ? globalThis : window);
