import { fireEvent, render, screen } from "@testing-library/react";
import { PasswordInput } from "../PasswordInput";

describe("PasswordInput", () => {
  it("toggles visibility and exposes the current state accessibly", () => {
    render(<PasswordInput aria-label="Password" value="sensitive" readOnly />);

    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("type", "password");

    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(input).toHaveAttribute("type", "text");
    expect(
      screen.getByRole("button", { name: "Hide password" }),
    ).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(screen.getByRole("button", { name: "Hide password" }));
    expect(input).toHaveAttribute("type", "password");
  });
});
