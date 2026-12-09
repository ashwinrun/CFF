import API from "@aws-amplify/api";
import {
  exportFilename,
  fetchFormExport
} from "../../admin/FormExport/exportForm";

const formListItem = {
  _id: { $oid: "abc123" },
  name: "My Form",
  tags: ["2026"],
  date_created: { $date: 1 }
};

afterEach(() => jest.restoreAllMocks());

it("builds a filename from the form name and id", () => {
  expect(exportFilename("My Form: 2026!", "abc123")).toEqual(
    "my-form-2026-abc123.json"
  );
  expect(exportFilename("", "abc123")).toEqual("form-abc123.json");
});

it("exports form info without responses", async () => {
  const get = jest
    .spyOn(API, "get")
    .mockResolvedValue({ res: { name: "My Form", schema: { a: 1 } } });
  const result = await fetchFormExport(formListItem, false);
  expect(get).toHaveBeenCalledTimes(1);
  expect(get).toHaveBeenCalledWith("CFF", "forms/abc123", {});
  expect(result.form).toEqual({ ...formListItem, schema: { a: 1 } });
  expect(result.responses).toBeUndefined();
});

it("includes responses when asked", async () => {
  jest
    .spyOn(API, "get")
    .mockImplementation((api, path) =>
      Promise.resolve(
        path === "forms/abc123/responses"
          ? { res: [{ value: { x: 1 } }] }
          : { res: { schema: {} } }
      )
    );
  const result = await fetchFormExport(formListItem, true);
  expect(result.responses).toEqual([{ value: { x: 1 } }]);
});
