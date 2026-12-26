import test from "node:test";
import assert from "node:assert/strict";
import {
  cleanAddressPart,
  isPlusCode,
  normalizeGoogleAddress,
} from "../src/utils/addressFormatter.ts";

test("isPlusCode detects standalone and leading Plus Codes", () => {
  assert.equal(isPlusCode("5V9G+2X"), true);
  assert.equal(isPlusCode("5V9G+2X Mumbai, Maharashtra"), true);
  assert.equal(isPlusCode("Sagar Tower"), false);
});

test("cleanAddressPart strips Plus Codes, null, undefined, and raw coords", () => {
  assert.equal(cleanAddressPart("5V9G+2X"), "");
  assert.equal(cleanAddressPart("5V9G+2X Jogeshwari West"), "Jogeshwari West");
  assert.equal(cleanAddressPart("19.1363, 72.8490"), "");
  assert.equal(cleanAddressPart("undefined"), "");
  assert.equal(cleanAddressPart("null"), "");
  assert.equal(cleanAddressPart("Flat 402, Sagar Tower"), "Flat 402, Sagar Tower");
});

test("normalizeGoogleAddress prioritizes building/society over area and formats cleanly", () => {
  const result = normalizeGoogleAddress(
    {
      name: "Sagar Tower",
      formatted_address:
        "5V9G+2X, Sagar Tower, Gautam Nagar, Jogeshwari West, Mumbai, Maharashtra 400102, India",
      address_components: [
        { long_name: "Sagar Tower", short_name: "Sagar Tower", types: ["premise"] },
        { long_name: "Gautam Nagar", short_name: "Gautam Nagar", types: ["sublocality_level_2", "sublocality"] },
        { long_name: "Jogeshwari West", short_name: "Jogeshwari West", types: ["sublocality_level_1", "sublocality"] },
        { long_name: "Mumbai", short_name: "Mumbai", types: ["locality"] },
        { long_name: "Maharashtra", short_name: "MH", types: ["administrative_area_level_1"] },
        { long_name: "400102", short_name: "400102", types: ["postal_code"] },
        { long_name: "India", short_name: "IN", types: ["country"] },
      ],
    },
    19.1363,
    72.849,
  );

  assert.equal(result.building, "Sagar Tower");
  assert.equal(result.city, "Mumbai");
  assert.equal(result.state, "Maharashtra");
  assert.equal(result.pincode, "400102");
  assert.ok(result.primaryAddress.startsWith("Sagar Tower"));
  assert.equal(result.formattedAddress.includes("5V9G+2X"), false);
});
