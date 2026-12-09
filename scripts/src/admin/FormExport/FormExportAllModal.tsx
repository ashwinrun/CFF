import React from "react";
import Modal from "react-responsive-modal";
import { downloadFormsExport } from "./exportForm";

interface IFormExportAllModalProps {
  forms: any[];
  // True when the list is narrowed by the search box.
  filtered: boolean;
  onClose: () => void;
}

interface IFormExportAllModalState {
  includeResponses: boolean;
  loading: boolean;
  done: number;
  message: string;
}

export default class FormExportAllModal extends React.Component<
  IFormExportAllModalProps,
  IFormExportAllModalState
> {
  state = { includeResponses: false, loading: false, done: 0, message: "" };

  async download() {
    this.setState({ loading: true, done: 0, message: "" });
    try {
      const data = await downloadFormsExport(
        this.props.forms,
        this.state.includeResponses,
        done => this.setState({ done })
      );
      const failed = data.forms.filter(e => e.error || e.responsesError);
      if (failed.length === 0) {
        this.props.onClose();
        return;
      }
      this.setState({
        loading: false,
        message: `Exported, but ${failed.length} of ${data.forms.length} forms could not be fully exported (see "error" / "responsesError" in the file).`
      });
    } catch (e) {
      this.setState({ loading: false, message: `Export failed: ${e}` });
    }
  }

  render() {
    const { forms, filtered, onClose } = this.props;
    const { includeResponses, loading, done, message } = this.state;
    const checkboxId = "ccmt-cff-export-all-responses";
    return (
      <Modal
        open
        onClose={onClose}
        closeOnOverlayClick={!loading}
        closeOnEsc={!loading}
        showCloseIcon={!loading}
      >
        <div className="ccmt-cff-Wrapper-Bootstrap">
          <h5 className="card-title">Export all forms</h5>
          <p>
            Downloads one JSON file with the schema, UI schema, form options and
            permissions of {forms.length} form{forms.length === 1 ? "" : "s"}
            {filtered ? " matching the current search" : ""}.
          </p>
          <div className="form-check mb-3">
            <input
              className="form-check-input"
              type="checkbox"
              id={checkboxId}
              checked={includeResponses}
              disabled={loading}
              onChange={e =>
                this.setState({ includeResponses: e.target.checked })
              }
            />
            <label className="form-check-label" htmlFor={checkboxId}>
              Include responses (slower; skipped for forms whose responses you
              can't view)
            </label>
          </div>
          {message && <div className="alert alert-warning">{message}</div>}
          <button
            className="btn btn-primary mr-2"
            disabled={loading}
            onClick={() => this.download()}
          >
            {loading
              ? `Exporting ${done} of ${forms.length}...`
              : "Download JSON"}
          </button>
          <button
            className="btn btn-outline-secondary"
            disabled={loading}
            onClick={onClose}
          >
            {message ? "Close" : "Cancel"}
          </button>
        </div>
      </Modal>
    );
  }
}
