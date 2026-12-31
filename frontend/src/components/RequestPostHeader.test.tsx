import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import RequestPostHeader from "./RequestPostHeader";

describe("RequestPostHeader", () => {
  it("keeps the blood group, metadata and status in one Facebook-style post header", () => {
    const html = renderToStaticMarkup(
      <RequestPostHeader
        bloodGroup="A+"
        title="Patient A's request"
        meta={
          <>
            <span>5 min ago</span>
            <span>2 units</span>
            <span>Test Hospital</span>
          </>
        }
        statusLabel="Urgent — within 24h"
        statusColor="text-blood-600"
        statusDot="bg-blood-500"
      />,
    );

    expect(html).toContain("A+");
    expect(html).toContain("Patient A&#x27;s request");
    expect(html).toContain("5 min ago");
    expect(html).toContain("2 units");
    expect(html).toContain("Test Hospital");
    expect(html).toContain("Urgent — within 24h");
    expect(html).toContain("<h2");
  });

  it("supports the detail page's single h1 without changing its public copy", () => {
    const html = renderToStaticMarkup(
      <RequestPostHeader
        bloodGroup="O+"
        title="Masked Patient"
        titleAs="h1"
        detail
        meta={<span>Listed today</span>}
        statusLabel="Scheduled request"
        statusColor="text-brand-600"
        statusDot="bg-brand-500"
      />,
    );

    expect(html).toContain("<h1");
    expect(html).toContain("Masked Patient");
    expect(html).toContain("Scheduled request");
    expect(html).not.toContain("contact_phone");
  });
});
