// ======================================================
// MAPBIOMAS - STABLE NATURAL FOREST
// Atlantic Forest biome in southern Brazil (PR, SC, RS)
// Study period: 2013-2024 (12 annual maps)
// Google Earth Engine JavaScript Code Editor
// ======================================================

// 1. SET THE STUDY PERIOD
// ------------------------------------------------------
// The first and last years are both included.

var startYear = 2013;
var endYear = 2024;
var numberOfYears = endYear - startYear + 1;


// 2. LOAD THE MAPBIOMAS LAND COVER DATA
// ------------------------------------------------------
// MapBiomas stores the land cover for each year in a
// separate band of the same image. Each pixel has a
// numerical code representing its land cover class.

var mapbiomas = ee.Image(
  'projects/mapbiomas-public/assets/brazil/lulc/collection10/mapbiomas_brazil_collection10_coverage_v2'
);

// Read the original projection and pixel grid from 2024.
// We will reuse this grid during export so that the output
// pixels remain aligned with the original MapBiomas data.

var projection = mapbiomas
  .select('classification_2024')
  .projection();

var grid = projection.getInfo();


// 3. LOAD THE TERRITORIAL BOUNDARIES
// ------------------------------------------------------
// FeatureCollections contain vector features, such as
// polygons representing Brazilian biomes and states.

var biomes = ee.FeatureCollection(
  'projects/mapbiomas-territories/assets/TERRITORIES/BRAZIL/WORKSPACE/BIOMES/BIOMES_v4'
);

var states = ee.FeatureCollection(
  'projects/mapbiomas-territories/assets/PLATFORM/demo/mapbiomas/brazil/territories/ESTADOS_IBGE_2025_F7EAF953/3f95fd9d-4b26-4243-8612-37b9d5b12a55'
);


// 4. SELECT THE STUDY TERRITORIES
// ------------------------------------------------------
// This function searches each feature's attribute values
// for any of the names in a list. It keeps matching
// features, without requiring us to know the field name.
// Portuguese names and spelling variants are retained
// because they may occur in the original dataset.

function selectTerritory(collection, names) {
  return collection.map(function(feature) {
    var values = feature.toDictionary().values();

    // Return 1 if a name is found; otherwise return 0.
    var matches = ee.List(names).map(function(name) {
      return ee.Algorithms.If(
        values.contains(name), 1, 0
      );
    });

    // A maximum of 1 means at least one name matched.
    return feature.set(
      'selected',
      matches.reduce(ee.Reducer.max())
    );
  }).filter(ee.Filter.eq('selected', 1));
}

// Select the Atlantic Forest biome.

var atlanticForest = selectTerritory(
  biomes, [
    'Mata Atlântica',
    'Mata Atlantica',
    'MATA ATLÂNTICA',
    'MATA ATLANTICA',
    'Atlantic Forest'
  ]
);

// Select Paraná, Santa Catarina and Rio Grande do Sul.

var southernStates = selectTerritory(
  states, [
    'Paraná', 'Parana', 'PARANÁ', 'PARANA', 'PR',
    'Santa Catarina', 'SANTA CATARINA', 'SC',
    'Rio Grande do Sul', 'RIO GRANDE DO SUL', 'RS'
  ]
);

// Print counts only, rather than complete vector features.
// This avoids requesting their full geometries for display
// in the Console. Check that the selected counts are valid.

print('Number of states:', southernStates.size());
print('Number of biome features:', atlanticForest.size());


// 5. DEFINE A SIMPLE EXPORT REGION
// ------------------------------------------------------
// Rectangle coordinates: [west, south, east, north].
// This is an enclosing box, NOT the exact study area.
// The biome and state masks below will define the exact
// geographic selection within this rectangle.

var exportRegion = ee.Geometry.Rectangle(
  [-58, -34, -47, -22],
  null,
  false
);

// Position the map over southern Brazil at zoom level 7.
Map.setCenter(-51.5, -27, 7);


// 6. SELECT THE ANNUAL LAND COVER BANDS
// ------------------------------------------------------
// Build the list classification_2013, classification_2014,
// ..., classification_2024, then select those bands only.

var bands = [];

for (var year = startYear; year <= endYear; year++) {
  bands.push('classification_' + year);
}

var classifications = mapbiomas.select(bands);

print('Selected bands:', bands);
print('Number of years:', bands.length);


// 7. CONVERT LAND COVER TO BINARY FOREST MAPS
// ------------------------------------------------------
// We define natural forest using these MapBiomas codes:
//  3 = Forest Formation
//  5 = Mangrove
//  6 = Floodable Forest
// 49 = Wooded Restinga (coastal forest)
//
// eq() tests whether a pixel equals a particular code.
// or() combines the four tests: any match becomes 1.
// Each annual band now contains:
// 1 = selected natural forest class
// 0 = any other class or missing observation
//
// unmask(0) ensures that missing annual observations do
// not qualify as stable forest.

var binaryForest = classifications
  .eq(3)
  .or(classifications.eq(5))
  .or(classifications.eq(6))
  .or(classifications.eq(49))
  .unmask(0)
  .toByte();


// 8. IDENTIFY FOREST THAT PERSISTS THROUGH ALL 12 YEARS
// ------------------------------------------------------
// Calculate the minimum binary value across the 12 bands
// independently for each pixel.
// A minimum of 1 means all 12 values are 1.
// A single 0 is enough to exclude a pixel.
//
// selfMask() hides pixels that have a value of 0.
// The remaining pixels all have a value of 1.
// toByte() stores these values as an 8-bit integer image.

var stableForest = binaryForest
  .reduce(ee.Reducer.min())
  .rename('stable_forest')
  .selfMask()
  .toByte();


// 9. APPLY THE GEOGRAPHIC MASKS
// ------------------------------------------------------
// Make two raster masks from the selected polygons:
// 1. Atlantic Forest biome
// 2. Southern Brazilian states
// clipToCollection() masks pixels outside each collection.
//
// updateMask() applies both masks to the stable forest.
// A pixel must be inside BOTH territories to remain valid.
// This avoids an explicit intersection of complex vectors.

var biomeMask = ee.Image.constant(1)
  .toByte()
  .clipToCollection(atlanticForest);

var southernStatesMask = ee.Image.constant(1)
  .toByte()
  .clipToCollection(southernStates);

stableForest = stableForest
  .updateMask(biomeMask)
  .updateMask(southernStatesMask)
  .clip(exportRegion)
  .setDefaultProjection(projection);


// 10. DISPLAY THE RESULT
// ------------------------------------------------------
// The green layer contains only eligible stable forest.
// Leave it switched off initially (false) to avoid
// expensive preview requests across a very large area.
// Zoom in to a small area before switching it on.

Map.addLayer(
  stableForest,
  {min: 0, max: 1, palette: ['006400']},
  'Stable natural forest - 2013-2024',
  false
);


// 11. EXPORT THE RASTER TO GOOGLE DRIVE
// ------------------------------------------------------
// Fill masked areas with the value 255 for export.
// The GeoTIFF metadata identifies 255 as NoData.
// Final values: 1 = stable natural forest; 255 = NoData.
//
// crs and crsTransform preserve the original pixel grid.
// shardSize controls the size of computation tiles.
// A large region may still produce several GeoTIFF files.
//
// Running the script creates a task. Open the Tasks tab,
// click RUN, review the settings, and click RUN again.

var exportImage = stableForest
  .unmask(255, false)
  .toByte();

Export.image.toDrive({
  image: exportImage,
  description: 'Stable_Forest_2013_2024',
  // Use a unique folder name to create it at the Drive root.
  folder: 'GEE_Stable_Forest_2013_2024',
  fileNamePrefix:
    'Stable_Forest_Atlantic_Forest_Southern_Brazil_2013_2024',
  region: exportRegion,
  crs: grid.crs,
  crsTransform: grid.transform,
  maxPixels: 1e13,
  shardSize: 128,
  fileFormat: 'GeoTIFF',
  formatOptions: {
    noData: 255,
    cloudOptimized: false
  }
});


// 12. SHOW A SHORT SUMMARY IN THE CONSOLE
// ------------------------------------------------------
// A successful Console summary does not mean that the
// export is complete. Check the Tasks tab for its status.

print('----------------------------------------');
print('MAPBIOMAS - STABLE NATURAL FOREST');
print('----------------------------------------');
print('Start year:', startYear);
print('End year:', endYear);
print('Number of years:', numberOfYears);
print('Forest class codes:', [3, 5, 6, 49]);
print('Original projection:', projection);
print('Nominal resolution (m):', projection.nominalScale());
print('1 = Stable natural forest');
print('255 = NoData');
print('Format: GeoTIFF - UInt8');
print('Google Drive folder: GEE_Stable_Forest_2013_2024');
print('Export task available in the Tasks tab.');