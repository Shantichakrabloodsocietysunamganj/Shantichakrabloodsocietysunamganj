import { describe, expect, it } from "vitest";
import { SOS_DEFAULT_DISTRICT, sosInitialFromRequest } from "./sosPrefill";

describe("sosInitialFromRequest", () => {
  it("maps the public request fields into the SOS form", () => {
    expect(
      sosInitialFromRequest({
        patient_name: "রহিম উদ্দিন",
        blood_group: "O+",
        units_needed: 2,
        hospital: "সুনামগঞ্জ সদর হাসপাতাল",
        district: "সুনামগঞ্জ",
        upazila: "সদর",
        needed_date: "2026-12-26",
      }),
    ).toEqual({
      patientName: "রহিম উদ্দিন",
      bloodGroup: "O+",
      units: "2",
      hospital: "সুনামগঞ্জ সদর হাসপাতাল",
      district: "সুনামগঞ্জ",
      upazila: "সদর",
      neededDate: "2026-12-26",
    });
  });

  it("keeps the form usable when fields are missing", () => {
    expect(sosInitialFromRequest({})).toEqual({
      patientName: "",
      bloodGroup: "",
      units: "1",
      hospital: "",
      district: SOS_DEFAULT_DISTRICT,
      upazila: "",
      neededDate: "",
    });
  });

  it("trims text and accepts a string unit count", () => {
    expect(
      sosInitialFromRequest({
        patient_name: "  নাম  ",
        blood_group: " AB- ",
        units_needed: "3",
        district: null,
      }),
    ).toMatchObject({
      patientName: "নাম",
      bloodGroup: "AB-",
      units: "3",
      district: SOS_DEFAULT_DISTRICT,
    });
  });
});
