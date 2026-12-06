import { fireEvent, render, screen } from "@testing-library/react";
import { vi } from "vitest";
import { PromptDialog } from "../PromptDialog";

describe("PromptDialog", () => {
  it("submits a selected action choice", () => {
    const onConfirm = vi.fn();

    render(
      <PromptDialog
        isOpen
        title="Record decision"
        options={{
          label: "Decision",
          required: true,
          defaultValue: "APPROVED",
          choices: [
            { label: "Approve", value: "APPROVED" },
            { label: "Reject", value: "REJECTED" },
          ],
        }}
        onCancel={vi.fn()}
        onConfirm={onConfirm}
      />,
    );

    fireEvent.change(screen.getByLabelText("Decision"), {
      target: { value: "REJECTED" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

    expect(onConfirm).toHaveBeenCalledWith("REJECTED");
  });

  it("requires non-empty reason text before confirming", () => {
    const onConfirm = vi.fn();

    render(
      <PromptDialog
        isOpen
        title="Cancel request"
        options={{ label: "Reason", required: true }}
        onCancel={vi.fn()}
        onConfirm={onConfirm}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));

    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "This field is required.",
    );
  });
});
