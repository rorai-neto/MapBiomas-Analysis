# MapBiomas-Analysis



\# Stable Natural Forest Mapping (2013–2024)



\## Overview



This tutorial provides a workflow for identifying and mapping stable natural

forest areas in Brazil between 2013 and 2024 using MapBiomas land use and

land cover data.



\## Background and Motivation



Forest inventory data were collected between 2013 and 2024. However,

the exact survey dates of individual forest inventory plots are unknown.



During this period, changes in land use and land cover may have occurred,

including:



\- Forest loss due to deforestation or land use conversion.

\- Forest regeneration in previously non-forested areas.



These changes may lead to inconsistencies between field inventory data

and remotely sensed observations.



\## Objective



The objective of this analysis is to identify areas that were consistently

classified as natural forest throughout the entire study period

(2013–2024).



The resulting stable natural forest map can be used as a spatial filter

to select forest inventory plots, reducing potential inconsistencies

associated with land use and land cover changes.



\## Data Source



This analysis uses annual land use and land cover maps provided by

MapBiomas Brazil, a platform that provides historical land use and land

cover information since 1985 based on Landsat satellite imagery.



\- Platform: MapBiomas Brazil

\- Website: https://brasil.mapbiomas.org/

\- Study period: 2013–2024

\- Spatial resolution: 30 m



\## Methodological Approach



1\. Access the annual MapBiomas land use and land cover maps.

2\. Identify natural forest areas for each year.

3\. Compare forest classifications across all years from 2013 to 2024.

4\. Retain only pixels consistently classified as natural forest

&#x20;  throughout the study period.

5\. Export the resulting stable natural forest map.



\## Expected Output



A spatial raster representing areas consistently classified as natural

forest between 2013 and 2024.



This map supports the integration of forest inventory and remote sensing

data by improving their temporal consistency.



\## Limitations



Forest stability is defined according to the MapBiomas land use and

land cover classification. Areas classified as stable natural forest

may still have experienced changes in forest structure, biomass,

species composition, or degradation that were not detected as land

cover transitions.

