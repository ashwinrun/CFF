import API from "@aws-amplify/api";
import FileSaver from "file-saver";

export interface IFormExport {
  exportedAt: string;
  form: any;
  responses?: any[];
}

export interface IFormsExport {
  exportedAt: string;
  forms: {
    form: any;
    responses?: any[];
    // Set when the form or its responses could not be fetched.
    error?: string;
    responsesError?: string;
  }[];
}

function saveJSON(data, filename: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json;charset=utf-8"
  });
  FileSaver.saveAs(blob, filename);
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
  saveJSON(data, exportFilename(formListItem.name, formListItem._id.$oid));
}

// Forms are fetched one at a time to avoid overloading the API. A form that
// fails is recorded in the export instead of aborting the whole export.
export async function fetchFormsExport(
  formListItems: any[],
  includeResponses: boolean,
  onProgress: (done: number) => void = () => {}
): Promise<IFormsExport> {
  const forms = [];
  for (const formListItem of formListItems) {
    const formId = formListItem._id.$oid;
    const item: IFormsExport["forms"][0] = { form: formListItem };
    try {
      const form = await API.get("CFF", `forms/${formId}`, {});
      item.form = { ...formListItem, ...form.res };
    } catch (e) {
      item.error = `${e}`;
    }
    if (includeResponses) {
      try {
        const responses = await API.get("CFF", `forms/${formId}/responses`, {});
        item.responses = responses.res;
      } catch (e) {
        item.responsesError = `${e}`;
      }
    }
    forms.push(item);
    onProgress(forms.length);
  }
  return { exportedAt: new Date().toISOString(), forms };
}

export async function downloadFormsExport(
  formListItems: any[],
  includeResponses: boolean,
  onProgress?: (done: number) => void
) {
  const data = await fetchFormsExport(
    formListItems,
    includeResponses,
    onProgress
  );
  saveJSON(data, `forms-export-${data.exportedAt.slice(0, 10)}.json`);
  return data;
}
