export function exportToCSV(
  type: string,
  locations: any[],
  roads: any[],
  lands: any[],
  poorHouseholds: any[] = []
) {
  let csv = "";
  let filename = `${type}-export.csv`;

  if (type === "locations") {
    csv =
      "No,Name,Status,Latitude,Longitude,Radius\n" +
      locations
        .map((l) =>
          [
            l.no,
            `"${l.name}"`,
            `"${l.status || ""}"`,
            l.latitude,
            l.longitude,
            l.radius || "",
          ].join(",")
        )
        .join("\n");
  } else if (type === "roads") {
    csv =
      "Name,Status,Length (m)\n" +
      roads
        .map((r) =>
          [`"${r.name}"`, `"${r.status}"`, (r.length || 0).toFixed(2)].join(",")
        )
        .join("\n");
  } else if (type === "reach") {
    csv =
      "Nama KK,Jumlah Jiwa,Tingkat Kemiskinan,Latitude,Longitude,Catatan\n" +
      poorHouseholds
        .map((h) =>
          [
            `"${h.head_name}"`,
            h.family_count,
            `"${h.poverty_level}"`,
            h.latitude,
            h.longitude,
            `"${h.notes || ""}"`,
          ].join(",")
        )
        .join("\n");
    filename = "poor-households-export.csv";
  } else {
    csv =
      "Name,Status,Area (m²)\n" +
      lands
        .map((l) =>
          [`"${l.name}"`, `"${l.status}"`, (l.area || 0).toFixed(2)].join(",")
        )
        .join("\n");
  }

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
