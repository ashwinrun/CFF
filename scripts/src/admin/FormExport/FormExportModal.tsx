import React from "react";
import Modal from "react-responsive-modal";
import { downloadFormExport } from "./exportForm";

interface IFormExportModalProps {
  form: any;
  canExportResponses: boolean;
  onClose: () => void;
}

interface IFormExportModalState {
  includeResponses: boolean;
  loading: boolean;
  error: string;
}

function formatDate(date) {
  return date && date.$date ? new Date(date.$date).toLocaleString() : "-";
}

export default class FormExportModal extends React.Component<
  IFormExportModalProps,
  IFormExportModalState
> {
  state = { includeResponses: false, loading: false, error: "" };

  async download() {
    this.setState({ loading: true, error: "" });
    try {
      await downloadFormExport(this.props.form, this.state.includeResponses);
      this.setState({ loading: false });
      this.props.onClose();
    } catch (e) {
      this.setState({ loading: false, error: `Export failed: ${e}` });
    }
  }

  render() {
    const { form, canExportResponses, onClose } = this.props;
    const { includeResponses, loading, error } = this.state;
    const checkboxId = `ccmt-cff-export-responses-${form._id.$oid}`;
    return (
      <Modal open onClose={onClose}>
        <div className="ccmt-cff-Wrapper-Bootstrap">
          <h5 className="card-title">Export form</h5>
          <table className="table table-sm">
            <tbody>
              <tr>
                <th>Name</th>
                <td>{form.name}</td>
              </tr>
              <tr>
                <th>ID</th>
                <td>
                  <code>{form._id.$oid}</code>
                </td>
              </tr>
              <tr>
                <th>Created</th>
                <td>{formatDate(form.date_created)}</td>
              </tr>
              <tr>
                <th>Modified</th>
                <td>{formatDate(form.date_modified)}</td>
              </tr>
              <tr>
                <th>Tags</th>
                <td>{(form.tags || []).join(", ") || "-"}</td>
              </tr>
            </tbody>
          </table>
          <p>
            Downloads a JSON file with the form's schema, UI schema, form
            options and permissions.
          </p>
          <div className="form-check mb-3">
            <input
              className="form-check-input"
              type="checkbox"
              id={checkboxId}
              checked={includeResponses}
              disabled={!canExportResponses || loading}
              onChange={e =>
                this.setState({ includeResponses: e.target.checked })
              }
            />
            <label className="form-check-label" htmlFor={checkboxId}>
              Include responses
              {!canExportResponses &&
                " (you don't have permission to view responses)"}
            </label>
          </div>
          {error && <div className="alert alert-danger">{error}</div>}
          <button
            className="btn btn-primary mr-2"
            disabled={loading}
            onClick={() => this.download()}
          >
            {loading ? "Exporting..." : "Download JSON"}
          </button>
          <button
            className="btn btn-outline-secondary"
            disabled={loading}
            onClick={onClose}
          >
            Cancel
          </button>
        </div>
      </Modal>
    );
  }
}
