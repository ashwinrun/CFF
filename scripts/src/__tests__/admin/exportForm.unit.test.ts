import API from "@aws-amplify/api";
import {
  exportFilename,
  fetchFormExport,
  fetchFormsExport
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

it("exports all forms and records per-form failures", async () => {
  const forms = [formListItem, { _id: { $oid: "def456" }, name: "Other" }];
  jest.spyOn(API, "get").mockImplementation((api, path) => {
    if (path === "forms/def456/responses") {
      return Promise.reject("Unauthorized");
    }
    return Promise.resolve(
      path.endsWith("/responses")
        ? { res: [{ x: 1 }] }
        : { res: { schema: {} } }
    );
  });
  const progress = jest.fn();
  const result = await fetchFormsExport(forms, true, progress);
  expect(progress.mock.calls).toEqual([[1], [2]]);
  expect(result.forms.map(e => e.form._id.$oid)).toEqual(["abc123", "def456"]);
  expect(result.forms[0].responses).toEqual([{ x: 1 }]);
  expect(result.forms[0].responsesError).toBeUndefined();
  expect(result.forms[1].form.schema).toEqual({});
  expect(result.forms[1].responses).toBeUndefined();
  expect(result.forms[1].responsesError).toEqual("Unauthorized");
});

it("does not fetch responses for export all unless asked", async () => {
  const get = jest.spyOn(API, "get").mockResolvedValue({ res: {} });
  await fetchFormsExport([formListItem], false);
  expect(get).toHaveBeenCalledTimes(1);
});
