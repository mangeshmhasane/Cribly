import { describe, expect, it } from "vitest";
import {
  parsePgFilters,
  sortOptions,
} from "../../../src/features/public/pgs/search-params";

describe("parsePgFilters", () => {
  it("defaults to popular sorting", () => {
    expect(parsePgFilters({})).toEqual({
      sort: "popular",
    });
  });

  it("accepts every supported sort option", () => {
    for (const sort of sortOptions) {
      expect(parsePgFilters({ sort })).toMatchObject({ sort });
    }
  });

  it("parses valid listing filters", () => {
    expect(
      parsePgFilters({
        city: "Hyderabad",
        locality: "Gachibowli",
        minRent: "8000",
        maxRent: "18000",
        genderAllowed: "UNISEX",
        propertyType: "PG",
        sharingType: "DOUBLE",
        budgetRange: "8000_12000",
        foodAvailable: "true",
        wifiAvailable: "1",
        acPreference: "AC",
        sort: "price_asc",
      }),
    ).toMatchObject({
      city: "Hyderabad",
      locality: "Gachibowli",
      minRent: 8000,
      maxRent: 18000,
      genderAllowed: "UNISEX",
      propertyType: "PG",
      sharingType: "DOUBLE",
      budgetRange: "8000_12000",
      foodAvailable: true,
      wifiAvailable: true,
      acPreference: "AC",
      sort: "price_asc",
    });
  });

  it("swaps rent bounds when min is greater than max", () => {
    expect(parsePgFilters({ minRent: "25000", maxRent: "10000" })).toMatchObject({
      minRent: 10000,
      maxRent: 25000,
    });
  });

  it("maps budget ranges to rent bounds", () => {
    expect(parsePgFilters({ budgetRange: "12000_18000" })).toMatchObject({
      budgetRange: "12000_18000",
      minRent: 12000,
      maxRent: 18000,
    });
  });

  it("keeps explicit rent bounds when a budget range is also present", () => {
    expect(
      parsePgFilters({
        budgetRange: "UNDER_8000",
        minRent: "9000",
        maxRent: "15000",
      }),
    ).toMatchObject({
      budgetRange: "UNDER_8000",
      minRent: 9000,
      maxRent: 15000,
    });
  });

  it("parses combined sidebar filters together", () => {
    expect(
      parsePgFilters({
        locality: "Madhapur",
        budgetRange: "18000_PLUS",
        sharingType: "SINGLE",
        genderAllowed: "UNISEX",
        propertyType: "PG",
        acPreference: "NON_AC",
        foodAvailable: "true",
        wifiAvailable: "true",
        sort: "available_beds",
      }),
    ).toMatchObject({
      locality: "Madhapur",
      budgetRange: "18000_PLUS",
      minRent: 18000,
      sharingType: "SINGLE",
      genderAllowed: "UNISEX",
      propertyType: "PG",
      acPreference: "NON_AC",
      foodAvailable: true,
      wifiAvailable: true,
      sort: "available_beds",
    });
  });

  it("ignores invalid enum and number inputs", () => {
    expect(
      parsePgFilters({
        minRent: "not-a-number",
        genderAllowed: "EVERYONE",
        propertyType: "APARTMENT",
        sort: "random",
      }),
    ).toEqual({
      sort: "popular",
    });
  });
});
