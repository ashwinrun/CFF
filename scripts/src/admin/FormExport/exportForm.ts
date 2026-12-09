import API from "@aws-amplify/api";
import FileSaver from "file-saver";

export interface IFormExport {
  exportedAt: string;
  form: any;
  responses?: any[];
}

export function exportFilename(name: string, formId: string) {
  const slug = (name || "form")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
  return `${slug || "form"}-${formId}.json`;
}

export async function fetchFormExport(
  formListItem,
  includeResponses: boolean
): Promise<IFormExport> {
  const formId = formListItem._id.$oid;
  const [form, responses] = await Promise.all([
    API.get("CFF", `forms/${formId}`, {}),
    includeResponses
      ? API.get("CFF", `forms/${formId}/responses`, {})
      : Promise.resolve(null)
  ]);
  return {
    exportedAt: new Date().toISOString(),
    // The form list has the dates and tags; the rendered form has the schemas.
    form: { ...formListItem, ...form.res },
    ...(responses ? { responses: responses.res } : {})
  };
}

export async function downloadFormExport(
  formListItem,
  includeResponses: boolean
) {
  const data = await fetchFormExport(formListItem, includeResponses);
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json;charset=utf-8"
  });
  FileSaver.saveAs(
    blob,
    exportFilename(formListItem.name, formListItem._id.$oid)
  );
}
