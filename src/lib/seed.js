// =============================================================================
// Aero.ai — Seed data. Populates a demo user + a spread of NYC buildings on
// first run so every page has something real to show. Also exports a sample
// portfolio CSV for the Portfolio Mode demo.
// =============================================================================

import { Buildings, Users, isSeeded, markSeeded } from "./entities.js";

const SEED_BUILDINGS = [
  { address: "1340 Webster Ave", building_name: "Webster Houses B", borough: "Bronx", zip_code: "10456", bbl: "2-02903-0014", property_type: "Multifamily Housing", square_feet: 184000, year_built: 1968, units: 220, neighborhood_id: "mott-haven", latitude: 40.8331, lng_offset: 0, longitude: -73.9112, public_dataset_match_status: "matched", oil_kbtu: 0, eui: 118, annual_utility_cost: 412000 },
  { address: "415 E 116th St", building_name: "El Barrio Apartments", borough: "Manhattan", zip_code: "10029", bbl: "1-01686-0028", property_type: "Multifamily Housing", square_feet: 96000, year_built: 1941, units: 102, neighborhood_id: "east-harlem", latitude: 40.7956, longitude: -73.9352, public_dataset_match_status: "matched", oil_kbtu: 720000, eui: 134 },
  { address: "560 Rockaway Ave", building_name: "Brownsville Commons", borough: "Brooklyn", zip_code: "11212", bbl: "3-03559-0021", property_type: "Multifamily Housing", square_feet: 142000, year_built: 1972, units: 168, neighborhood_id: "brownsville", latitude: 40.6601, longitude: -73.9081, public_dataset_match_status: "matched", eui: 102 },
  { address: "88-19 Sutphin Blvd", building_name: "Jamaica Plaza Retail", borough: "Queens", zip_code: "11432", bbl: "4-09712-0040", property_type: "Retail", square_feet: 64000, year_built: 1986, units: 12, neighborhood_id: "jamaica", latitude: 40.7039, longitude: -73.8087, public_dataset_match_status: "partial", eui: 88 },
  { address: "1180 Fulton St", building_name: "Bed-Stuy Tower", borough: "Brooklyn", zip_code: "11216", bbl: "3-01829-0001", property_type: "Multifamily Housing", square_feet: 121000, year_built: 1958, units: 134, neighborhood_id: "bed-stuy", latitude: 40.6809, longitude: -73.9495, public_dataset_match_status: "matched", eui: 96 },
  { address: "640 5th Ave (Sunset Park)", building_name: "Sunset Industrial Lofts", borough: "Brooklyn", zip_code: "11220", bbl: "3-00821-0033", property_type: "Office", square_feet: 210000, year_built: 1925, units: 0, neighborhood_id: "sunset-park", latitude: 40.6571, longitude: -74.0089, public_dataset_match_status: "matched", eui: 109 },
  { address: "200 Park Ave (Midtown)", building_name: "Midtown Class-A Office", borough: "Manhattan", zip_code: "10018", bbl: "1-00995-0001", property_type: "Office", square_feet: 480000, year_built: 1998, units: 0, neighborhood_id: "midtown", latitude: 40.7536, longitude: -73.9832, public_dataset_match_status: "matched", eui: 79 },
  { address: "31 Garden Pl", building_name: "(Homeowner) Brownstone", borough: "Brooklyn", zip_code: "11215", bbl: "3-01075-0045", property_type: "Single Family Home", square_feet: 2600, year_built: 1910, units: 1, neighborhood_id: "park-slope", latitude: 40.6724, longitude: -73.9801, public_dataset_match_status: "partial", oil_kbtu: 64000, eui: 61 },
];

const DEMO_USER = {
  name: "Demo Analyst",
  email: "demo@aero.ai",
  role: "analyst",
  organization: "Aero.ai Demo",
  user_type: "agency",
};

export async function ensureSeeded() {
  if (isSeeded()) return;
  await Users.create(DEMO_USER);
  for (const b of SEED_BUILDINGS) {
    const { lng_offset, ...rest } = b;
    await Buildings.create(rest);
  }
  markSeeded();
}

export const SAMPLE_PORTFOLIO_CSV = `Building Name,Address,Borough,ZIP,Property Type,SqFt,Year Built,Units,Site EUI,ENERGY STAR,Neighborhood
Hope Gardens A,21 Bushwick Ave,Brooklyn,11206,Multifamily Housing,158000,1969,180,121,38,Bedford-Stuyvesant
Hope Gardens B,25 Bushwick Ave,Brooklyn,11206,Multifamily Housing,162000,1969,184,128,34,Bedford-Stuyvesant
Soundview Tower,1515 Story Ave,Bronx,10473,Multifamily Housing,201000,1965,236,139,29,Mott Haven
Concourse Plaza,840 Grand Concourse,Bronx,10451,Multifamily Housing,176000,1971,198,114,41,Mott Haven
Sutphin Commercial,89-02 Sutphin Blvd,Queens,11435,Retail,72000,1988,8,92,52,Jamaica
Flatlands Senior,4200 Flatlands Ave,Brooklyn,11234,Multifamily Housing,98000,1976,120,87,58,Brownsville
Harlem River Houses,2790 8th Ave,Manhattan,10039,Multifamily Housing,134000,1937,150,146,24,East Harlem
Sunset Logistics,55 35th St,Brooklyn,11232,Office,188000,1929,0,118,33,Sunset Park
Midtown North Tower,1411 Broadway,Manhattan,10018,Office,520000,2001,0,76,71,Midtown
Park Slope Co-op,180 7th Ave,Brooklyn,11215,Multifamily Housing,64000,1922,58,64,66,Park Slope
St George Mixed Use,10 Hyatt St,Staten Island,10301,Retail,41000,1991,14,81,55,St. George
Flushing Heights,142-20 Roosevelt Ave,Queens,11354,Multifamily Housing,112000,1979,128,79,62,Flushing`;
