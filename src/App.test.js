import { render, screen } from "@testing-library/react";
import App from "./App";

test("renders mini crm dashboard heading", () => {
  render(<App />);
  const heading = screen.getByText(/mini crm dashboard/i);
  expect(heading).toBeInTheDocument();
});
