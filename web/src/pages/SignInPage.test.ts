import { describe, expect, it } from "vitest";
import { signInErrorKey } from "@/pages/SignInPage";

describe("signInErrorKey", () => {
  it("explains a rejected email domain from the identity callback", () => {
    expect(signInErrorKey("?auth_error=domain_not_allowed")).toBe("auth.error.domainNotAllowed");
    expect(signInErrorKey("?auth_error=email_unverified")).toBe("auth.error.emailUnverified");
  });

  it("ignores unknown or missing error codes", () => {
    expect(signInErrorKey("?auth_error=<script>")).toBeNull();
    expect(signInErrorKey("?return_to=/projects")).toBeNull();
    expect(signInErrorKey("")).toBeNull();
  });
});
