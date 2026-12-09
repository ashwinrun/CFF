import React from "react";
import { Link } from "react-router-dom";
import { ContextMenu, MenuItem, ContextMenuTrigger } from "react-contextmenu";
import FormPageMenu from "../FormPageMenu";
import CreatableSelect from "react-select/creatable";
import { isEqual } from "lodash";
import FormExportModal from "../FormExport/FormExportModal";

function hashCode(str) {
  // java String#hashCode
  var hash = 0;
  for (var i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return hash;
}

function intToRGB(number) {
  return "#" + (number >>> 0).toString(16).slice(-6);
}

export default class extends React.Component<
  {
    form: any;
    highlightForm: any;
    highlighted: boolean;
    delete: any;
    createForm: any;
    allTags: any[];
    onTagChange: any;
    hasPermission: any;
  },
  { showExport: boolean }
> {
  state = { showExport: false };
  shouldComponentUpdate(prevProps, prevState) {
    // Only update when highlight state, tags or the export modal are changed -- for efficiency.
    return (
      this.props.highlighted !== prevProps.highlighted ||
      this.state.showExport !== prevState.showExport ||
      !isEqual(this.props.form.tags, prevProps.form.tags)
    );
  }
  render() {
    const {
      form,
      highlightForm,
      highlighted,
      delete: delete_,
      createForm,
      allTags,
      onTagChange,
      hasPermission
    } = this.props;
    const editingTags = highlighted && hasPermission("Forms_Edit");
    const tags = form.tags || [];
    const showExport = () => this.setState({ showExport: true });
    return (
      <>
        <ContextMenuTrigger id={form._id.$oid}>
          <div
            className={
              "cff-form-row" + (highlighted ? " cff-form-row-selected" : "")
            }
            onClick={() => highlightForm()}
            key={form["_id"]["$oid"]}
            onContextMenu={() => highlightForm()}
          >
            <div className="cff-form-row-name">{form["name"]}</div>
            <div className="col-sm d-none">
              Modified{" "}
              {new Date(form["date_modified"]["$date"]).toLocaleDateString()}
            </div>
            <div className="col-sm d-none">
              Created{" "}
              {new Date(form["date_created"]["$date"]).toLocaleDateString()}
            </div>
            <div className="cff-form-row-tags">
              {!editingTags &&
                tags.map(tag => (
                  <span className="cff-tag" key={tag}>
                    {tag}
                  </span>
                ))}
              {editingTags && (
                <CreatableSelect
                  isMulti
                  placeholder="Select tags"
                  onChange={e => onTagChange((e || []).map(item => item.value))}
                  value={tags.map(e => ({ value: e, label: e }))}
                  options={allTags.map(tag => ({
                    value: tag,
                    label: tag,
                    color: intToRGB(hashCode(tag))
                  }))}
                />
              )}
            </div>
            <div
              className="cff-form-row-actions"
              onClick={e => e.stopPropagation()}
            >
              {hasPermission("Forms_Edit") && (
                <Link
                  className="btn btn-sm btn-link d-none d-md-inline-block"
                  to={`/admin/${form._id.$oid}/edit/`}
                >
                  Edit
                </Link>
              )}
              {hasPermission("Responses_View") && (
                <Link
                  className="btn btn-sm btn-link d-none d-md-inline-block"
                  to={`/admin/${form._id.$oid}/responses/`}
                >
                  Responses
                </Link>
              )}
              {hasPermission("Forms_PermissionsView") && (
                <Link
                  className="btn btn-sm btn-link d-none d-md-inline-block"
                  to={`/admin/${form._id.$oid}/share/`}
                >
                  Share
                </Link>
              )}
              <button
                className="btn btn-sm btn-outline-secondary"
                title="Export form"
                onClick={() => showExport()}
              >
                <span className="oi oi-data-transfer-download mr-1" />
                Export
              </button>
            </div>
          </div>
        </ContextMenuTrigger>
        {highlighted && (
          <div className="d-block d-sm-none cff-form-row-menu">
            <FormPageMenu
              formId={form._id.$oid}
              ItemComponent={props => (
                <span className="btn btn-sm btn-outline-primary">
                  {props.children}
                </span>
              )}
              onDelete={e => delete_()}
              onDuplicate={e => createForm()}
              onExport={showExport}
            />
          </div>
        )}
        <ContextMenu className="d-none d-sm-block" id={form["_id"]["$oid"]}>
          <FormPageMenu
            formId={form._id.$oid}
            ItemComponent={props => <MenuItem>{props.children}</MenuItem>}
            onDelete={e => delete_()}
            onDuplicate={e => createForm()}
            onExport={showExport}
          />
        </ContextMenu>
        {this.state.showExport && (
          <FormExportModal
            form={form}
            canExportResponses={hasPermission("Responses_View")}
            onClose={() => this.setState({ showExport: false })}
          />
        )}
      </>
    );
  }
}
