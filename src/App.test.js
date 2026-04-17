import { render, screen } from "@testing-library/react";
import App from "./App";

test("renders the quiz assessment dashboard", () => {
  render(<App />);

  expect(
    screen.getByRole("heading", { name: /quiz assessment/i }),
  ).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /combined/i })).toBeInTheDocument();
  expect(screen.getAllByText(/120 questions/i)).toHaveLength(2);
  expect(screen.getByRole("button", { name: /submit assessment/i })).toBeInTheDocument();
});
