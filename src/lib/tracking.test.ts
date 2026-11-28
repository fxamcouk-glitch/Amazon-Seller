import { describe, expect, it } from "vitest";
import { TRACK_TOKEN, carrierTracking, newTrackToken, orderSteps } from "./tracking";

describe("order tracking", () => {
  it("makes long, URL-safe, different tokens", () => {
    const a = newTrackToken();
    expect(TRACK_TOKEN.test(a)).toBe(true);
    expect(a).not.toBe(newTrackToken());
  });

  it("links to the carrier's tracking page, and only for a safe tracking number", () => {
    expect(carrierTracking("ROYALMAIL", "AB 1234 5678 9GB")).toEqual({
      name: "Royal Mail", number: "AB123456789GB", url: "https://www.royalmail.com/track-your-item#/tracking-results/AB123456789GB",
    });
    expect(carrierTracking("AMZN_UK", "Q123456789").url).toBe("https://track.amazon.co.uk/tracking/Q123456789");
    expect(carrierTracking("Hermes", "H01234567890123").name).toBe("Evri");
    expect(carrierTracking("Mystery Couriers", "123456")).toEqual({ name: "Mystery Couriers", number: "123456", url: null });
    expect(carrierTracking("DPD", "<script>").url).toBeNull();
  });

  it("shows the steps reached so far", () => {
    const waiting = orderSteps({ shippedAt: null, carrier: null, trackingNumber: null });
    expect(waiting.map((s) => s.done)).toEqual([true, false, false, false]);
    expect(waiting[2].note).toBe("We'll email your tracking link as soon as it's on its way");

    const posted = orderSteps({ shippedAt: new Date("2026-11-30T10:00:00Z"), carrier: "Royal Mail", trackingNumber: "AB123456789GB" });
    expect(posted.map((s) => s.done)).toEqual([true, true, true, false]);
    expect(posted[1].note).toBe("Posted on Monday 30 November");
    expect(posted[2].link).toEqual({ href: "https://www.royalmail.com/track-your-item#/tracking-results/AB123456789GB", label: "Track with Royal Mail" });
  });
});
