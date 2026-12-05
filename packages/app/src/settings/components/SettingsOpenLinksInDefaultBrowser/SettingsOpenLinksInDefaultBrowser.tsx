import { Switcher } from '@getstation/theme';
import * as React from 'react';
// @ts-ignore: no declaration file
import injectSheet from 'react-jss';
import { compose } from 'redux';
import { withGetOpenLinksInDefaultBrowserStatus, withEnableOpenLinksInDefaultBrowser } from './queries@local.gql.generated';

export interface Classes {
  container: string,
  item: string,
  title: string,
  settingName: string,
  checkbox: string,
  label: string,
}

export interface Props {
  classes?: Classes
  isOpenLinksInDefaultBrowser: boolean,
  onOpenLinksInDefaultBrowser: (enabled: boolean) => any
  loading: boolean,
}

const styles = {
  container: {
    maxWidth: '600px',
    paddingTop: '10px',
    paddingBottom: '10px',
  },
  item: {
  },
  settingName: {
    marginBottom: 8,
    textTransform: 'uppercase',
    fontSize: 14,
    fontWeight: 'bold',
  },
  checkbox: {
    '-webkit-appearance': 'checkbox',
    marginRight: 10,
    marginBottom: 20,
    borderRadius: 2,
    width: 14,
    height: 14,
  },
  label: {
  },
};

@injectSheet(styles)
class SettingsOpenLinksInDefaultBrowser extends React.Component<Props, {}> {
  render() {
    const { classes, loading, isOpenLinksInDefaultBrowser } = this.props;

    const handleSwitcherChange = (e: React.ChangeEvent<HTMLInputElement>) =>
      this.props.onOpenLinksInDefaultBrowser(e.target.checked);
    return (
      <div className={classes!.container}>
        <div className={classes!.item}>
          <p className={classes!.settingName}>LINKS</p>
          <Switcher
            disabled={loading} // if no data yet we disable
            checked={isOpenLinksInDefaultBrowser}
            onChange={handleSwitcherChange}
          />
          <div className={classes!.label}>
            Always open links in my default browser
          </div>
        </div>
      </div>
    );
  }
}

const connect = compose(
  withGetOpenLinksInDefaultBrowserStatus({
    props: ({ data }) => ({
      loading: !data || data.loading,
      isOpenLinksInDefaultBrowser: !!data && Boolean(data.openLinksInDefaultBrowser),
    }),
  }),
  withEnableOpenLinksInDefaultBrowser({
    props: ({ mutate }) => ({
      onOpenLinksInDefaultBrowser: (enabled: boolean) => mutate && mutate({ variables: { enabled } }),
    }),
  }),
);

export default connect(SettingsOpenLinksInDefaultBrowser);
