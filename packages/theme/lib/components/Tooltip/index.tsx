import PopperJS from 'popper.js';
import * as React from 'react';
// @ts-ignore: no declaration file
import ReactHoverObserver from 'react-hover-observer';
import injectSheet, { WithStylesProps } from 'react-jss';
import { Manager, Popper, Reference } from 'react-popper';
import classNames = require('classnames');

interface OwnProps {
  children?: React.ReactNode;
  className?: string;
  tooltip?: string;
  placement?: PopperJS.Placement;
  offset?: string;
  hintClassname?: string;
  alternate?: boolean;
  themeGradient?: string;
}

interface State {
  isHovering: boolean;
  tooltipShown: boolean;
  /** `tooltip` of the previous render, to detect a tooltip text that just appeared. */
  previousTooltip?: string;
}

const styles = {
  hint: {
    width: 137,
    margin: [0, 0, 0, 2] as any,
    padding: [5, 10, 6] as any,
    fontSize: 11,
    fontWeight: 700,
    textAlign: 'center' as 'center',
    color: '#FFF',
    backgroundColor: '#333',
    borderRadius: 2,
  },
  alternate: {
    borderRadius: 12,
    backgroundImage: ((props: OwnProps) => props.themeGradient || 'initial') as any,
  },
};

type Props = OwnProps & WithStylesProps<typeof styles>;

class TooltipImpl extends React.PureComponent<Props, State> {
  static defaultProps = {
    placement: 'right' as PopperJS.Placement,
    offset: '0, 2',
  };

  constructor(props: Props) {
    super(props);
    this.state = {
      isHovering: false,
      tooltipShown: false,
      previousTooltip: props.tooltip,
    };
    this.handleHoverChanged = this.handleHoverChanged.bind(this);
  }

  /**
   * `tooltipShown` means "the tooltip has been dismissed" (it is not rendered while true):
   *  - a tooltip text that appears while the target is hovered is held back until the pointer
   *    leaves (`handleHoverChanged` resets the flag), so it does not pop up under the cursor;
   *  - otherwise, as long as the target is not hovered, the flag is cleared.
   * Derived from the props (not set in an effect) so that no frame renders with a stale flag.
   */
  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    const tooltipAppeared = Boolean(props.tooltip && !state.previousTooltip);

    let tooltipShown = state.tooltipShown;
    if (tooltipAppeared) {
      tooltipShown = true;
    } else if (!state.isHovering) {
      tooltipShown = false;
    }

    if (tooltipShown === state.tooltipShown && props.tooltip === state.previousTooltip) {
      return null;
    }
    return { tooltipShown, previousTooltip: props.tooltip };
  }

  handleHoverChanged({ isHovering }: { isHovering: boolean }) {
    this.setState({ isHovering });

    if (!isHovering && this.state.tooltipShown) {
      this.setState({ isHovering: false, tooltipShown: false });
    }
  }

  render() {
    const { children, tooltip, placement, classes, offset, hintClassname, alternate } = this.props;

    return (
      <div className={this.props.className}>
        <Manager>
          <Reference>
            {({ ref }) => (
              <div ref={ref}>
                <ReactHoverObserver
                  hoverDelayInMs={500}
                  onHoverChanged={this.handleHoverChanged}
                  shouldDecorateChildren={false}
                >
                  {children}
                </ReactHoverObserver>
              </div>
            )}
          </Reference>
          {!this.state.tooltipShown &&
            tooltip &&
            this.state.isHovering && (
              <Popper
                placement={placement}
                modifiers={{
                  preventOverflow: { enabled: true, boundariesElement: 'viewport' },
                  offset: { offset },
                }}
                positionFixed={true}
              >
                {({ ref, style, placement: givenPlacement }) => (
                  <div
                    ref={ref}
                    style={style}
                    data-placement={givenPlacement}
                    className={classNames(classes.hint, hintClassname, { [classes.alternate]: alternate })}
                  >
                    {tooltip}
                  </div>
                )}

              </Popper>
            )}
        </Manager>
      </div>
    );
  }
}

export const Tooltip = injectSheet(styles)(TooltipImpl);
